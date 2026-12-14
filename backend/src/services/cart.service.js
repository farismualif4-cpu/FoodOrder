const { prisma } = require('../config/database');
const AppError = require('../utils/AppError');

const CART_INCLUDE = {
  restaurant: {
    select: {
      id: true,
      name: true,
      slug: true,
      deliveryFee: true,
      isOpen: true,
      isActive: true,
    },
  },
  items: {
    include: {
      menuItem: {
        select: {
          id: true,
          restaurantId: true,
          name: true,
          price: true,
          stock: true,
          isAvailable: true,
          imageUrl: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  },
};

function formatCart(cart) {
  if (!cart || !cart.items || cart.items.length === 0) {
    return {
      id: cart?.id || null,
      userId: cart?.userId || null,
      restaurantId: null,
      restaurant: null,
      items: [],
      itemCount: 0,
      subtotal: 0,
      deliveryFee: 0,
      totalAmount: 0,
    };
  }

  let subtotal = 0;
  let itemCount = 0;

  const items = cart.items.map((item) => {
    const unitPrice = Number(item.menuItem.price);
    const lineSubtotal = Number((unitPrice * item.quantity).toFixed(2));
    subtotal += lineSubtotal;
    itemCount += item.quantity;

    return {
      id: item.id,
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      unitPrice,
      subtotal: lineSubtotal,
      menuItem: {
        ...item.menuItem,
        price: unitPrice,
      },
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  const deliveryFee = cart.restaurant ? Number(cart.restaurant.deliveryFee) : 0;
  const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

  return {
    id: cart.id,
    userId: cart.userId,
    restaurantId: cart.restaurantId,
    restaurant: cart.restaurant
      ? {
          ...cart.restaurant,
          deliveryFee,
        }
      : null,
    items,
    itemCount,
    subtotal,
    deliveryFee,
    totalAmount,
  };
}

async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: CART_INCLUDE,
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: CART_INCLUDE,
    });
  }

  return cart;
}

async function getMyCart(userId) {
  const cart = await getOrCreateCart(userId);
  return formatCart(cart);
}

async function addItemToCart(userId, { menuItemId, quantity, replaceCart = false }) {
  const menuItem = await prisma.menuItem.findUnique({
    where: { id: menuItemId },
    include: {
      restaurant: true,
    },
  });

  if (!menuItem) {
    throw new AppError('Menu item not found', 404, 'MENU_ITEM_NOT_FOUND');
  }

  if (!menuItem.restaurant.isActive) {
    throw new AppError('Restaurant is currently unavailable', 400, 'RESTAURANT_UNAVAILABLE');
  }

  if (!menuItem.restaurant.isOpen) {
    throw new AppError('Restaurant is currently closed', 400, 'RESTAURANT_CLOSED');
  }

  if (!menuItem.isAvailable) {
    throw new AppError('This menu item is currently unavailable', 400, 'MENU_UNAVAILABLE');
  }

  if (menuItem.stock < quantity) {
    throw new AppError(
      `Insufficient stock for ${menuItem.name}. Available: ${menuItem.stock}`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  const cart = await getOrCreateCart(userId);

  const isCrossRestaurantReplace =
    Boolean(cart.restaurantId) &&
    cart.restaurantId !== menuItem.restaurantId &&
    cart.items.length > 0;

  if (isCrossRestaurantReplace && !replaceCart) {
    throw new AppError(
      'Your cart contains items from another restaurant. Clear your cart or confirm replacing it.',
      409,
      'DIFFERENT_RESTAURANT'
    );
  }

  const existingItem =
    !isCrossRestaurantReplace
      ? cart.items.find((item) => item.menuItemId === menuItem.id)
      : null;

  const targetQuantity = (existingItem ? existingItem.quantity : 0) + quantity;

  if (targetQuantity > menuItem.stock) {
    throw new AppError(
      `Cannot add ${quantity} more. Only ${menuItem.stock} available in stock`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  await prisma.$transaction(
    async (tx) => {
      if (isCrossRestaurantReplace) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }

      await tx.cart.update({
        where: { id: cart.id },
        data: { restaurantId: menuItem.restaurantId },
      });

      if (existingItem) {
        await tx.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: targetQuantity },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            menuItemId: menuItem.id,
            quantity: targetQuantity,
          },
        });
      }
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return getMyCart(userId);
}

async function updateCartItemQuantity(userId, itemId, quantity) {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: true,
      menuItem: {
        include: {
          restaurant: true,
        },
      },
    },
  });

  if (!cartItem) {
    throw new AppError('Cart item not found', 404, 'CART_ITEM_NOT_FOUND');
  }

  if (cartItem.cart.userId !== userId) {
    throw new AppError(
      'You do not have permission to modify this cart item',
      403,
      'FORBIDDEN'
    );
  }

  if (!cartItem.menuItem.restaurant.isActive || !cartItem.menuItem.restaurant.isOpen) {
    throw new AppError('Restaurant is currently closed', 400, 'RESTAURANT_CLOSED');
  }

  if (!cartItem.menuItem.isAvailable) {
    throw new AppError('This menu item is no longer available', 400, 'MENU_UNAVAILABLE');
  }

  if (quantity > cartItem.menuItem.stock) {
    throw new AppError(
      `Insufficient stock for ${cartItem.menuItem.name}. Available: ${cartItem.menuItem.stock}`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity },
  });

  return getMyCart(userId);
}

async function removeCartItem(userId, itemId) {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true },
  });

  if (!cartItem) {
    throw new AppError('Cart item not found', 404, 'CART_ITEM_NOT_FOUND');
  }

  if (cartItem.cart.userId !== userId) {
    throw new AppError(
      'You do not have permission to remove this cart item',
      403,
      'FORBIDDEN'
    );
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.cartItem.delete({ where: { id: itemId } });
      const remainingCount = await tx.cartItem.count({
        where: { cartId: cartItem.cartId },
      });
      if (remainingCount === 0) {
        await tx.cart.update({
          where: { id: cartItem.cartId },
          data: { restaurantId: null },
        });
      }
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return getMyCart(userId);
}

async function clearMyCart(userId) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (cart) {
    await prisma.$transaction(
      async (tx) => {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await tx.cart.update({
          where: { id: cart.id },
          data: { restaurantId: null },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );
  }

  return getMyCart(userId);
}

module.exports = {
  getMyCart,
  addItemToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearMyCart,
  formatCart,
};
