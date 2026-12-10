const { z } = require('zod');
const {
  optionalBooleanFromInput,
  optionalImageUrl,
} = require('./restaurant.validator');

const listMenusSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
    search: z.string().trim().max(120).optional(),
    categoryId: z.string().trim().min(1).optional(),
    restaurantId: z.string().trim().min(1).optional(),
    isAvailable: optionalBooleanFromInput,
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    sort: z
      .enum(['newest', 'price_asc', 'price_desc', 'name_asc'])
      .default('newest'),
  }),
});

const createMenuSchema = z.object({
  body: z.object({
    restaurantId: z
      .string({ required_error: 'Restaurant ID is required' })
      .trim()
      .min(1, 'Restaurant ID is required'),
    categoryId: z
      .string({ required_error: 'Category ID is required' })
      .trim()
      .min(1, 'Category ID is required'),
    name: z
      .string({ required_error: 'Menu item name is required' })
      .trim()
      .min(2, 'Menu item name must be at least 2 characters')
      .max(120, 'Menu item name must not exceed 120 characters'),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters')
      .optional(),
    price: z.coerce
      .number({
        required_error: 'Price is required',
        invalid_type_error: 'Price must be a valid number',
      })
      .positive('Price must be greater than 0')
      .max(100000000, 'Price exceeds maximum allowed value'),
    stock: z.coerce
      .number({ invalid_type_error: 'Stock must be an integer' })
      .int('Stock must be a whole number')
      .min(0, 'Stock cannot be negative')
      .max(100000, 'Stock exceeds maximum allowed value')
      .default(0),
    isAvailable: optionalBooleanFromInput.default(true),
    imageUrl: optionalImageUrl,
    imagePublicId: z.string().trim().max(255).nullable().optional(),
  }),
});

const updateMenuSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Menu item ID is required'),
  }),
  body: z.object({
    categoryId: z.string().trim().min(1).optional(),
    name: z
      .string()
      .trim()
      .min(2, 'Menu item name must be at least 2 characters')
      .max(120, 'Menu item name must not exceed 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters')
      .nullable()
      .optional(),
    price: z.coerce
      .number({ invalid_type_error: 'Price must be a valid number' })
      .positive('Price must be greater than 0')
      .max(100000000, 'Price exceeds maximum allowed value')
      .optional(),
    stock: z.coerce
      .number({ invalid_type_error: 'Stock must be an integer' })
      .int('Stock must be a whole number')
      .min(0, 'Stock cannot be negative')
      .max(100000, 'Stock exceeds maximum allowed value')
      .optional(),
    isAvailable: optionalBooleanFromInput,
    imageUrl: optionalImageUrl,
    imagePublicId: z.string().trim().max(255).nullable().optional(),
  }),
});

const updateAvailabilitySchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Menu item ID is required'),
  }),
  body: z.object({
    isAvailable: z.boolean({ required_error: 'isAvailable boolean is required' }),
  }),
});

module.exports = {
  listMenusSchema,
  createMenuSchema,
  updateMenuSchema,
  updateAvailabilitySchema,
};
