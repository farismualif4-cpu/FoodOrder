const crypto = require('crypto');
const { prisma } = require('../config/database');
const midtrans = require('../config/midtrans');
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
    provider: payment.provider || null,
    providerOrderId: payment.providerOrderId || null,
    providerTransactionId: payment.providerTransactionId || null,
    providerStatus: payment.providerStatus || null,
    qrCodeUrl: payment.qrCodeUrl || null,
    qrString: payment.qrString || null,
    expiresAt: payment.expiresAt || null,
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

function parseMidtransExpiry(expiryTime) {
  if (!expiryTime || typeof expiryTime !== 'string') {
    return null;
  }
  const trimmed = expiryTime.trim();
  const hasTimezone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
  const isoCandidate = hasTimezone
    ? trimmed
    : `${trimmed.replace(' ', 'T')}+07:00`;
  const parsed = new Date(isoCandidate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function mapMidtransStatus(transactionStatus, fraudStatus) {
  const normalized = String(transactionStatus || '').toLowerCase();
  if (normalized === 'settlement') return 'PAID';
  if (normalized === 'capture') {
    return String(fraudStatus || '').toLowerCase() === 'challenge' ? 'PENDING' : 'PAID';
  }
  if (normalized === 'pending') return 'PENDING';
  if (normalized === 'expire') return 'EXPIRED';
  if (['cancel', 'deny', 'failure'].includes(normalized)) return 'FAILED';
  if (['refund', 'partial_refund'].includes(normalized)) return 'REFUNDED';
  return 'PENDING';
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

async function createQrisPayment(customerId, { orderId }) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      payment: true,
      customer: {
        select: { id: true, name: true, email: true, phone: true },
      },
    },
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

  if (order.payment?.status === 'PAID') {
    throw new AppError('This order has already been paid', 409, 'ALREADY_PAID');
  }

  if (order.payment?.status === 'REFUNDED') {
    throw new AppError(
      'Payment for this order has been refunded',
      400,
      'PAYMENT_REFUNDED'
    );
  }

  // Reuse active unexpired PENDING QRIS payment if already created
  if (
    order.payment &&
    order.payment.method === 'MIDTRANS_QRIS' &&
    order.payment.status === 'PENDING' &&
    order.payment.qrCodeUrl &&
    (!order.payment.expiresAt || new Date(order.payment.expiresAt) > new Date())
  ) {
    const existing = await prisma.payment.findUnique({
      where: { id: order.payment.id },
      include: PAYMENT_INCLUDE,
    });
    return formatPayment(existing);
  }

  const providerOrderId = `${order.orderNumber}-QR-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  // Authoritative gross_amount always sourced from database Order.totalAmount
  const chargeResponse = await midtrans.createQrisCharge({
    orderId: providerOrderId,
    grossAmount: order.totalAmount,
    customerDetails: order.customer
      ? {
          first_name: order.customer.name,
          email: order.customer.email,
          ...(order.customer.phone ? { phone: order.customer.phone } : {}),
        }
      : undefined,
  });

  const qrAction = (chargeResponse.actions || []).find(
    (action) => action.name === 'generate-qr-code'
  );
  const qrCodeUrl = qrAction?.url || null;
  const qrString = chargeResponse.qr_string || null;
  const expiresAt = parseMidtransExpiry(chargeResponse.expiry_time);
  const providerTransactionId = chargeResponse.transaction_id || null;
  const providerStatus = chargeResponse.transaction_status || 'pending';

  if (!qrCodeUrl && !qrString) {
    throw new AppError(
      'Midtrans did not return a QRIS code for this transaction',
      502,
      'MIDTRANS_QR_MISSING'
    );
  }

  const savedPayment = await prisma.$transaction(
    async (tx) => {
      const currentOrder = await tx.order.findUnique({
        where: { id: order.id },
        include: { payment: true },
      });

      if (!currentOrder) {
        throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
      }

      if (currentOrder.payment) {
        const updated = await tx.payment.updateMany({
          where: {
            id: currentOrder.payment.id,
            status: { notIn: ['PAID', 'REFUNDED'] },
          },
          data: {
            amount: currentOrder.totalAmount,
            method: 'MIDTRANS_QRIS',
            status: 'PENDING',
            transactionRef: providerOrderId,
            provider: 'MIDTRANS',
            providerOrderId,
            providerTransactionId,
            providerStatus,
            qrCodeUrl,
            qrString,
            expiresAt,
            paidAt: null,
          },
        });

        if (updated.count === 0) {
          throw new AppError(
            'This order has already been paid or refunded',
            409,
            'ALREADY_PAID'
          );
        }

        return tx.payment.findUnique({
          where: { id: currentOrder.payment.id },
          include: PAYMENT_INCLUDE,
        });
      }

      return tx.payment.create({
        data: {
          orderId: currentOrder.id,
          amount: currentOrder.totalAmount,
          method: 'MIDTRANS_QRIS',
          status: 'PENDING',
          transactionRef: providerOrderId,
          provider: 'MIDTRANS',
          providerOrderId,
          providerTransactionId,
          providerStatus,
          qrCodeUrl,
          qrString,
          expiresAt,
        },
        include: PAYMENT_INCLUDE,
      });
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return formatPayment(savedPayment);
}

async function applyMidtransStatusUpdate({
  providerOrderId,
  grossAmount,
  transactionStatus,
  fraudStatus,
  transactionId,
  expiryTime,
}) {
  return prisma.$transaction(
    async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { providerOrderId },
        include: PAYMENT_INCLUDE,
      });

      if (!payment) {
        throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
      }

      if (grossAmount !== undefined && grossAmount !== null) {
        const receivedAmount = Number(grossAmount);
        const expectedAmount = Number(payment.amount);
        if (
          Number.isNaN(receivedAmount) ||
          Math.abs(receivedAmount - expectedAmount) >= 0.01
        ) {
          throw new AppError(
            'Notification gross_amount does not match order payment amount',
            400,
            'AMOUNT_MISMATCH'
          );
        }
      }

      // Idempotency: once PAID or REFUNDED, never re-process duplicate notifications
      if (payment.status === 'PAID' || payment.status === 'REFUNDED') {
        return { payment: formatPayment(payment), idempotent: true };
      }

      const nextStatus = mapMidtransStatus(transactionStatus, fraudStatus);
      const parsedExpiry = expiryTime ? parseMidtransExpiry(expiryTime) : null;

      if (
        payment.status === nextStatus &&
        payment.providerStatus === transactionStatus
      ) {
        return { payment: formatPayment(payment), idempotent: true };
      }

      const updateResult = await tx.payment.updateMany({
        where: {
          id: payment.id,
          status: { notIn: ['PAID', 'REFUNDED'] },
        },
        data: {
          status: nextStatus,
          providerStatus: transactionStatus,
          ...(transactionId ? { providerTransactionId: transactionId } : {}),
          ...(parsedExpiry ? { expiresAt: parsedExpiry } : {}),
          ...(nextStatus === 'PAID' ? { paidAt: new Date() } : {}),
        },
      });

      if (updateResult.count === 0) {
        const latest = await tx.payment.findUnique({
          where: { id: payment.id },
          include: PAYMENT_INCLUDE,
        });
        return { payment: formatPayment(latest), idempotent: true };
      }

      if (nextStatus === 'PAID' && payment.order.status === 'PENDING') {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: 'CONFIRMED' },
        });
      }

      const updatedPayment = await tx.payment.findUnique({
        where: { id: payment.id },
        include: PAYMENT_INCLUDE,
      });

      return { payment: formatPayment(updatedPayment), idempotent: false };
    },
    { maxWait: 10000, timeout: 20000 }
  );
}

async function handleMidtransNotification(payload) {
  const isValidSignature = midtrans.verifyNotificationSignature({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    signatureKey: payload.signature_key,
  });

  if (!isValidSignature) {
    throw new AppError(
      'Invalid Midtrans notification signature',
      401,
      'INVALID_SIGNATURE'
    );
  }

  return applyMidtransStatusUpdate({
    providerOrderId: payload.order_id,
    grossAmount: payload.gross_amount,
    transactionStatus: payload.transaction_status,
    fraudStatus: payload.fraud_status,
    transactionId: payload.transaction_id,
    expiryTime: payload.expiry_time,
  });
}

async function checkQrisPaymentStatus(idOrOrderId, currentUser) {
  const payment = await getPaymentById(idOrOrderId, currentUser);

  if (
    payment.method === 'MIDTRANS_QRIS' &&
    payment.status === 'PENDING' &&
    payment.providerOrderId &&
    midtrans.isMidtransConfigured()
  ) {
    const statusResponse = await midtrans.getTransactionStatus(
      payment.providerOrderId
    );
    const updated = await applyMidtransStatusUpdate({
      providerOrderId: payment.providerOrderId,
      grossAmount: statusResponse.gross_amount,
      transactionStatus: statusResponse.transaction_status,
      fraudStatus: statusResponse.fraud_status,
      transactionId: statusResponse.transaction_id,
      expiryTime: statusResponse.expiry_time,
    });
    return updated.payment;
  }

  return payment;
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
  createQrisPayment,
  handleMidtransNotification,
  checkQrisPaymentStatus,
  listCustomerPayments,
  listAllPayments,
  getPaymentById,
};
