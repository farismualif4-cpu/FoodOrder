const { z } = require('zod');

const ORDER_STATUS_VALUES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'DELIVERING',
  'COMPLETED',
  'CANCELLED',
];

function normalizeOrderStatusInput(value) {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  if (upper === 'ON_DELIVERY') return 'DELIVERING';
  return upper;
}

const checkoutSchema = z.object({
  body: z.object({
    deliveryAddress: z
      .string({ required_error: 'Delivery address is required' })
      .trim()
      .min(5, 'Delivery address must be at least 5 characters')
      .max(255, 'Delivery address must not exceed 255 characters'),
    notes: z
      .string()
      .trim()
      .max(500, 'Notes must not exceed 500 characters')
      .optional(),
  }),
});

const listOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
    status: z.preprocess(
      (val) => (val === '' || val === undefined ? undefined : normalizeOrderStatusInput(val)),
      z.enum(ORDER_STATUS_VALUES).optional()
    ),
    restaurantId: z.string().trim().min(1).optional(),
  }),
});

const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Order ID is required'),
  }),
  body: z.object({
    status: z.preprocess(
      normalizeOrderStatusInput,
      z.enum(ORDER_STATUS_VALUES, {
        errorMap: () => ({
          message: `Status must be one of: ${ORDER_STATUS_VALUES.join(', ')}`,
        }),
      })
    ),
  }),
});

module.exports = {
  ORDER_STATUS_VALUES,
  normalizeOrderStatusInput,
  checkoutSchema,
  listOrdersSchema,
  updateOrderStatusSchema,
};
