const crypto = require('crypto');
const { prisma } = require('../config/database');
const { ROLES, normalizeRole } = require('../constants/roles');
const AppError = require('../utils/AppError');

const VALID_TRANSITIONS = Object.freeze({
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['DELIVERING', 'COMPLETED', 'CANCELLED'],
  DELIVERING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
});

const ORDER_INCLUDE = {
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  },
  restaurant: {
    select: {
      id: true,
      name: true,
      slug: true,
      ownerId: true,
      address: true,
      phone: true,
    },
  },
  items: {
    orderBy: { createdAt: 'asc' },
  },
  payment: true,
};

function formatOrder(order) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    restaurantId: order.restaurantId,
    status: order.status,
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.deliveryFee),
    totalAmount: Number(order.totalAmount),
    deliveryAddress: order.deliveryAddress,
    notes: order.notes,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    ...(order.customer ? { customer: order.customer } : {}),
    ...(order.restaurant ? { restaurant: order.restaurant } : {}),
    ...(order.payment !== undefined
      ? {
          payment: order.payment
            ? {
                id: order.payment.id,
                orderId: order.payment.orderId,
                amount: Number(order.payment.amount),
                method: order.payment.method,
                status: order.payment.status,
                transactionRef: order.payment.transactionRef,
                paidAt: order.payment.paidAt,
                createdAt: order.payment.createdAt,
              }
            : null,
        }
      : {}),
    ...(order.items
      ? {
          items: order.items.map((item) => ({
            id: item.id,
            menuItemId: item.menuItemId,
            itemName: item.itemName,
            unitPrice: Number(item.unitPrice),
            quantity: item.quantity,
            subtotal: Number(item.subtotal),
          })),
        }
      : {}),
  };
}

function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `FO-${timestamp}-${suffix}`;
}

async function checkoutFromCart(customerId, { deliveryAddress, notes }) {
  const createdOrder = await prisma.$transaction(
    async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { userId: customerId },
      include: {
        restaurant: true,
        items: {
          include: {
            menuItem: true,
          },
          orderBy: { menuItemId: 'asc' },
        },
      },
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      throw new AppError('Your cart is empty', 400, 'EMPTY_CART');
    }

    const restaurant = cart.restaurant;
    if (!restaurant || !restaurant.isActive) {
      throw new AppError(
        'Selected restaurant is currently unavailable',
        400,
        'RESTAURANT_UNAVAILABLE'
      );
    }

    if (!restaurant.isOpen) {
      throw new AppError(
        'Restaurant is currently closed and cannot accept orders',
        400,
        'RESTAURANT_CLOSED'
      );
    }

    let subtotal = 0;
    const orderItemsData = [];

    for (const cartItem of cart.items) {
      const menu = cartItem.menuItem;

      if (!menu || menu.restaurantId !== restaurant.id) {
        throw new AppError(
          'All items in an order must belong to the same restaurant',
          400,
          'INVALID_CART_ITEMS'
        );
      }

      if (!menu.isAvailable) {
        throw new AppError(
          `Menu item "${menu.name}" is no longer available`,
          400,
          'MENU_UNAVAILABLE'
        );
      }

      // Atomic stock check and decrement to prevent overselling or partial deductions
      const stockUpdate = await tx.menuItem.updateMany({
        where: {
          id: menu.id,
          isAvailable: true,
          stock: { gte: cartItem.quantity },
        },
        data: {
          stock: { decrement: cartItem.quantity },
        },
      });

      if (stockUpdate.count === 0) {
        throw new AppError(
          `Insufficient stock for "${menu.name}"`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      const unitPrice = Number(menu.price);
      const lineSubtotal = Number((unitPrice * cartItem.quantity).toFixed(2));
      subtotal = Number((subtotal + lineSubtotal).toFixed(2));

      orderItemsData.push({
        menuItemId: menu.id,
        itemName: menu.name,
        unitPrice,
        quantity: cartItem.quantity,
        subtotal: lineSubtotal,
      });
    }

    const deliveryFee = Number(restaurant.deliveryFee);
    const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerId,
        restaurantId: restaurant.id,
        status: 'PENDING',
        subtotal,
        deliveryFee,
        totalAmount,
        deliveryAddress,
        notes: notes || null,
        items: {
          create: orderItemsData,
        },
      },
      include: ORDER_INCLUDE,
    });

    await Promise.all([
      tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      }),
      tx.cart.update({
        where: { id: cart.id },
        data: { restaurantId: null },
      }),
    ]);

    return order;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return formatOrder(createdOrder);
}

async function listCustomerOrders(customerId, { page = 1, limit = 12, status }) {
  const where = {
    customerId,
    ...(status ? { status } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: items.map(formatOrder),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function listOwnerOrders(currentUser, { page = 1, limit = 12, status, restaurantId }) {
  const role = normalizeRole(currentUser.role);

  if (restaurantId && role !== ROLES.ADMIN) {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });
    if (!restaurant) {
      throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
    }
    if (restaurant.ownerId !== currentUser.id) {
      throw new AppError(
        'You do not have permission to view orders for this restaurant',
        403,
        'FORBIDDEN'
      );
    }
  }

  const where = {
    ...(role === ROLES.ADMIN
      ? {}
      : { restaurant: { ownerId: currentUser.id } }),
    ...(restaurantId ? { restaurantId } : {}),
    ...(status ? { status } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: items.map(formatOrder),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function listAllOrders({ page = 1, limit = 12, status, restaurantId }) {
  const where = {
    ...(status ? { status } : {}),
    ...(restaurantId ? { restaurantId } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: items.map(formatOrder),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getOrderById(orderId, currentUser) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: ORDER_INCLUDE,
  });

  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const role = normalizeRole(currentUser.role);
  const isCustomerOwner = order.customerId === currentUser.id;
  const isRestaurantOwner = order.restaurant?.ownerId === currentUser.id;

  if (role === ROLES.ADMIN || (role === ROLES.CUSTOMER && isCustomerOwner) || (role === ROLES.RESTAURANT_OWNER && isRestaurantOwner)) {
    return formatOrder(order);
  }

  throw new AppError(
    'You do not have permission to view this order',
    403,
    'FORBIDDEN'
  );
}

async function updateOrderStatus(orderId, nextStatus, currentUser) {
  const updated = await prisma.$transaction(
    async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: true,
        items: true,
        payment: true,
      },
    });

    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    const role = normalizeRole(currentUser.role);
    if (role !== ROLES.ADMIN && order.restaurant.ownerId !== currentUser.id) {
      throw new AppError(
        'You do not have permission to update orders for this restaurant',
        403,
        'FORBIDDEN'
      );
    }

    const allowedNext = VALID_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        `Cannot transition order status from ${order.status} to ${nextStatus}`,
        400,
        'INVALID_STATUS_TRANSITION'
      );
    }

    if (nextStatus === 'CANCELLED') {
      for (const item of order.items) {
        if (item.menuItemId) {
          await tx.menuItem.updateMany({
            where: { id: item.menuItemId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      if (order.payment && order.payment.status === 'PAID') {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: 'REFUNDED' },
        });
      }
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: nextStatus },
      include: ORDER_INCLUDE,
    });
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return formatOrder(updated);
}

async function cancelCustomerOrder(orderId, customerId) {
  const cancelled = await prisma.$transaction(
    async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    if (order.customerId !== customerId) {
      throw new AppError(
        'You do not have permission to cancel this order',
        403,
        'FORBIDDEN'
      );
    }

    if (order.status !== 'PENDING') {
      throw new AppError(
        'Only PENDING orders can be cancelled by the customer',
        400,
        'INVALID_STATUS_TRANSITION'
      );
    }

    for (const item of order.items) {
      if (item.menuItemId) {
        await tx.menuItem.updateMany({
          where: { id: item.menuItemId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
      include: ORDER_INCLUDE,
    });
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return formatOrder(cancelled);
}

module.exports = {
  VALID_TRANSITIONS,
  checkoutFromCart,
  listCustomerOrders,
  listOwnerOrders,
  listAllOrders,
  getOrderById,
  updateOrderStatus,
  cancelCustomerOrder,
};
