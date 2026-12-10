const express = require('express');
const orderController = require('../controllers/order.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const { idParamSchema } = require('../validators/common.validator');
const {
  checkoutSchema,
  listOrdersSchema,
  updateOrderStatusSchema,
} = require('../validators/order.validator');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.CUSTOMER),
  validate(checkoutSchema),
  orderController.checkout
);
router.get(
  '/my',
  authorize(ROLES.CUSTOMER),
  validate(listOrdersSchema),
  orderController.getMyOrders
);
router.get(
  '/restaurant',
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(listOrdersSchema),
  orderController.getRestaurantOrders
);
router.get(
  '/',
  authorize(ROLES.ADMIN),
  validate(listOrdersSchema),
  orderController.getAllOrders
);
router.get('/:id', validate(idParamSchema), orderController.getOrderById);
router.patch(
  '/:id/status',
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);
router.post(
  '/:id/cancel',
  authorize(ROLES.CUSTOMER),
  validate(idParamSchema),
  orderController.cancelOrder
);

module.exports = router;
