const crypto = require('crypto');
const { prisma } = require('../config/database');
const { ROLES, normalizeRole } = require('../constants/roles');
const AppError = require('../utils/AppError');

const PAYMENT_INCLUDE = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      customerId: true,
      restaurantId: true,
      status: true,
      subtotal: true,
      deliveryFee: true,
      totalAmount: true,
      deliveryAddress: true,
      createdAt: true,
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      restaurant: {
        select: {
          id: true,
          name: true,
          ownerId: true,
        },
      },
    },
  },
};

function formatPayment(payment) {
  return {
    id: payment.id,
    orderId: payment.orderId,
    amount: Number(payment.amount),
    method: payment.method,
    status: payment.status,
    transactionRef: payment.transactionRef,
    paidAt: payment.paidAt,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    ...(payment.order
      ? {
          order: {
            ...payment.order,
            subtotal: Number(payment.order.subtotal),
            deliveryFee: Number(payment.order.deliveryFee),
            totalAmount: Number(payment.order.totalAmount),
          },
        }
      : {}),
  };
}

function generateTransactionRef(prefix = 'PAY') {
  const ts = Date.now().toString(36).toUpperCase();
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${ts}-${hex}`;
}

async function simulateOrderPayment(customerId, { orderId, method, outcome = 'SUCCESS' }) {
  const result = await prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order) {
        throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
      }

      if (order.customerId !== customerId) {
        throw new AppError(
          'You do not have permission to pay for this order',
          403,
          'FORBIDDEN'
        );
      }

      if (order.status === 'CANCELLED') {
        throw new AppError(
          'Cannot process payment for a cancelled order',
          400,
          'ORDER_CANCELLED'
        );
      }

      if (order.payment) {
        if (order.payment.status === 'PAID') {
          throw new AppError(
            'This order has already been paid',
            409,
            'ALREADY_PAID'
          );
        }
        if (order.payment.status === 'REFUNDED') {
          throw new AppError(
            'Payment for this order has been refunded',
            400,
            'PAYMENT_REFUNDED'
          );
        }
      }

      // Amount is strictly sourced from backend Order.totalAmount
      const authoritativeAmount = order.totalAmount;
      const isSuccess = outcome === 'SUCCESS';
      const nextPaymentStatus = isSuccess ? 'PAID' : 'FAILED';
      const paidAt = isSuccess ? new Date() : null;
      const transactionRef = generateTransactionRef(isSuccess ? 'SIM' : 'FAIL');

      let savedPayment;
      if (order.payment) {
        const updatedCount = await tx.payment.updateMany({
          where: {
            id: order.payment.id,
            status: { notIn: ['PAID', 'REFUNDED'] },
          },
          data: {
            amount: authoritativeAmount,
            method,
            status: nextPaymentStatus,
            transactionRef,
            paidAt,
          },
        });

        if (updatedCount.count === 0) {
          throw new AppError(
            'This order has already been paid or refunded',
            409,
            'ALREADY_PAID'
          );
        }

        savedPayment = await tx.payment.findUnique({
          where: { id: order.payment.id },
          include: PAYMENT_INCLUDE,
        });
      } else {
        savedPayment = await tx.payment.create({
          data: {
            orderId: order.id,
            amount: authoritativeAmount,
            method,
            status: nextPaymentStatus,
            transactionRef,
            paidAt,
          },
          include: PAYMENT_INCLUDE,
        });
      }

      if (isSuccess && order.status === 'PENDING') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'CONFIRMED' },
        });
        savedPayment.order.status = 'CONFIRMED';
      }

      return savedPayment;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return formatPayment(result);
}

async function listCustomerPayments(customerId, { page = 1, limit = 12, status }) {
  const where = {
    order: { customerId },
    ...(status ? { status } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: PAYMENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    items: items.map(formatPayment),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function listAllPayments({ page = 1, limit = 12, status }) {
  const where = {
    ...(status ? { status } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: PAYMENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    items: items.map(formatPayment),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getPaymentById(idOrOrderId, currentUser) {
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [{ id: idOrOrderId }, { orderId: idOrOrderId }],
    },
    include: PAYMENT_INCLUDE,
  });

  if (!payment) {
    throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
  }

  const role = normalizeRole(currentUser.role);
  const isCustomerOwner = payment.order.customerId === currentUser.id;
  const isRestaurantOwner = payment.order.restaurant?.ownerId === currentUser.id;

  if (
    role === ROLES.ADMIN ||
    (role === ROLES.CUSTOMER && isCustomerOwner) ||
    (role === ROLES.RESTAURANT_OWNER && isRestaurantOwner)
  ) {
    return formatPayment(payment);
  }

  throw new AppError(
    'You do not have permission to view this payment',
    403,
    'FORBIDDEN'
  );
}

module.exports = {
  simulateOrderPayment,
  listCustomerPayments,
  listAllPayments,
  getPaymentById,
};
