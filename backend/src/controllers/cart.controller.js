const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const cartService = require('../services/cart.service');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getMyCart(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart retrieved successfully',
    data: cart,
  });
});

const addCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItemToCart(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Item added to cart',
    data: cart,
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateCartItemQuantity(
    req.user.id,
    req.params.itemId,
    req.body.quantity
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart item updated',
    data: cart,
  });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCartItem(req.user.id, req.params.itemId);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart item removed',
    data: cart,
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearMyCart(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cart cleared',
    data: cart,
  });
});

module.exports = {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
};
