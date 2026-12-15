const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const paymentService = require('../services/payment.service');

const simulatePayment = asyncHandler(async (req, res) => {
  const payment = await paymentService.simulateOrderPayment(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message:
      payment.status === 'PAID'
        ? 'Simulated payment succeeded'
        : 'Simulated payment failed',
    data: payment,
  });
});

const createQrisPayment = asyncHandler(async (req, res) => {
  const payment = await paymentService.createQrisPayment(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'QRIS payment transaction created',
    data: payment,
  });
});

const handleMidtransNotification = asyncHandler(async (req, res) => {
  const result = await paymentService.handleMidtransNotification(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: result.idempotent
      ? 'Notification already processed (idempotent)'
      : 'Payment notification processed successfully',
    data: result.payment,
  });
});

const checkPaymentStatus = asyncHandler(async (req, res) => {
  const payment = await paymentService.checkQrisPaymentStatus(
    req.params.id,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment status checked successfully',
    data: payment,
  });
});

const getMyPayments = asyncHandler(async (req, res) => {
  const result = await paymentService.listCustomerPayments(req.user.id, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment history retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getAllPayments = asyncHandler(async (req, res) => {
  const result = await paymentService.listAllPayments(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'All payments retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await paymentService.getPaymentById(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment details retrieved successfully',
    data: payment,
  });
});

module.exports = {
  simulatePayment,
  createQrisPayment,
  handleMidtransNotification,
  checkPaymentStatus,
  getMyPayments,
  getAllPayments,
  getPaymentById,
};
