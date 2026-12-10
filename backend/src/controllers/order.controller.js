const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const orderService = require('../services/order.service');

const checkout = asyncHandler(async (req, res) => {
  const order = await orderService.checkoutFromCart(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Order placed successfully',
    data: order,
  });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listCustomerOrders(req.user.id, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Order history retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getRestaurantOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listOwnerOrders(req.user, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Restaurant orders retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getAllOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listAllOrders(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'All orders retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Order retrieved successfully',
    data: order,
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(
    req.params.id,
    req.body.status,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Order status updated successfully',
    data: order,
  });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelCustomerOrder(req.params.id, req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Order cancelled successfully',
    data: order,
  });
});

module.exports = {
  checkout,
  getMyOrders,
  getRestaurantOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
};
