const express = require('express');
const paymentController = require('../controllers/payment.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const { idParamSchema } = require('../validators/common.validator');
const {
  listPaymentsSchema,
  simulatePaymentSchema,
  createQrisPaymentSchema,
  midtransNotificationSchema,
} = require('../validators/payment.validator');

const router = express.Router();

// Midtrans Sandbox/Production webhook notification (verified via SHA-512 signature_key)
router.post(
  '/midtrans/notification',
  validate(midtransNotificationSchema),
  paymentController.handleMidtransNotification
);

router.use(authenticate);

router.post(
  '/qris',
  authorize(ROLES.CUSTOMER),
  validate(createQrisPaymentSchema),
  paymentController.createQrisPayment
);
router.post(
  '/simulate',
  authorize(ROLES.CUSTOMER),
  validate(simulatePaymentSchema),
  paymentController.simulatePayment
);
router.get(
  '/my',
  authorize(ROLES.CUSTOMER),
  validate(listPaymentsSchema),
  paymentController.getMyPayments
);
router.get(
  '/',
  authorize(ROLES.ADMIN),
  validate(listPaymentsSchema),
  paymentController.getAllPayments
);
router.get(
  '/:id/status',
  validate(idParamSchema),
  paymentController.checkPaymentStatus
);
router.get('/:id', validate(idParamSchema), paymentController.getPaymentById);

module.exports = router;
