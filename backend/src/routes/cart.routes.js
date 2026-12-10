const express = require('express');
const cartController = require('../controllers/cart.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const {
  addCartItemSchema,
  cartItemParamSchema,
  updateCartItemSchema,
} = require('../validators/cart.validator');

const router = express.Router();

router.use(authenticate, authorize(ROLES.CUSTOMER));

router.get('/', cartController.getCart);
router.delete('/', cartController.clearCart);
router.post('/items', validate(addCartItemSchema), cartController.addCartItem);
router.patch(
  '/items/:itemId',
  validate(updateCartItemSchema),
  cartController.updateCartItem
);
router.delete(
  '/items/:itemId',
  validate(cartItemParamSchema),
  cartController.removeCartItem
);

module.exports = router;
