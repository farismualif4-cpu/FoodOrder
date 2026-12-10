const { z } = require('zod');

const PAYMENT_METHOD_VALUES = [
  'SIMULATED_CARD',
  'SIMULATED_EWALLET',
  'SIMULATED_VA',
  'CASH_ON_DELIVERY',
];

const PAYMENT_STATUS_VALUES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

const simulatePaymentSchema = z.object({
  body: z.object({
    orderId: z
      .string({ required_error: 'Order ID is required' })
      .trim()
      .min(1, 'Order ID is required'),
    method: z.enum(PAYMENT_METHOD_VALUES, {
      errorMap: () => ({
        message: `Payment method must be one of: ${PAYMENT_METHOD_VALUES.join(', ')}`,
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
  listPaymentsSchema,
};
