const { z } = require('zod');

const SIMULATED_METHOD_VALUES = [
  'SIMULATED_CARD',
  'SIMULATED_EWALLET',
  'SIMULATED_VA',
  'CASH_ON_DELIVERY',
];

const PAYMENT_METHOD_VALUES = ['MIDTRANS_QRIS', ...SIMULATED_METHOD_VALUES];

const PAYMENT_STATUS_VALUES = ['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED'];

const createQrisPaymentSchema = z.object({
  body: z.object({
    orderId: z
      .string({ required_error: 'Order ID is required' })
      .trim()
      .min(1, 'Order ID is required'),
  }),
});

const midtransNotificationSchema = z.object({
  body: z.object({
    order_id: z.string().trim().min(1, 'order_id is required'),
    status_code: z.union([z.string(), z.number()]).transform((val) => String(val).trim()),
    gross_amount: z.union([z.string(), z.number()]).transform((val) => String(val).trim()),
    transaction_status: z.string().trim().min(1, 'transaction_status is required'),
    signature_key: z.string().trim().min(1, 'signature_key is required'),
    transaction_id: z.string().optional(),
    payment_type: z.string().optional(),
    fraud_status: z.string().optional(),
    expiry_time: z.string().optional(),
  }),
});

const simulatePaymentSchema = z.object({
  body: z.object({
    orderId: z
      .string({ required_error: 'Order ID is required' })
      .trim()
      .min(1, 'Order ID is required'),
    method: z.enum(SIMULATED_METHOD_VALUES, {
      errorMap: () => ({
        message: `Payment method must be one of: ${SIMULATED_METHOD_VALUES.join(', ')}`,
      }),
    }),
    outcome: z.enum(['SUCCESS', 'FAIL']).default('SUCCESS'),
  }),
});

const listPaymentsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
    status: z.preprocess(
      (val) => (val === '' || val === undefined ? undefined : String(val).trim().toUpperCase()),
      z.enum(PAYMENT_STATUS_VALUES).optional()
    ),
  }),
});

module.exports = {
  PAYMENT_METHOD_VALUES,
  PAYMENT_STATUS_VALUES,
  simulatePaymentSchema,
  createQrisPaymentSchema,
  midtransNotificationSchema,
  listPaymentsSchema,
};
