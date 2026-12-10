const { z } = require('zod');

const addCartItemSchema = z.object({
  body: z.object({
    menuItemId: z
      .string({ required_error: 'Menu item ID is required' })
      .trim()
      .min(1, 'Menu item ID is required'),
    quantity: z.coerce
      .number({ invalid_type_error: 'Quantity must be a number' })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(100, 'Quantity must not exceed 100')
      .default(1),
    replaceCart: z.boolean().optional().default(false),
  }),
});

const updateCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().min(1, 'Cart item ID is required'),
  }),
  body: z.object({
    quantity: z.coerce
      .number({
        required_error: 'Quantity is required',
        invalid_type_error: 'Quantity must be a number',
      })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(100, 'Quantity must not exceed 100'),
  }),
});

const cartItemParamSchema = z.object({
  params: z.object({
    itemId: z.string().min(1, 'Cart item ID is required'),
  }),
});

module.exports = {
  addCartItemSchema,
  updateCartItemSchema,
  cartItemParamSchema,
};
