const { z } = require('zod');

const optionalBooleanFromInput = z.preprocess((value) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'true') return true;
    if (lower === 'false') return false;
  }
  return value;
}, z.boolean().optional());

const optionalImageUrl = z.preprocess((value) => {
  if (value === undefined) return undefined;
  if (value === null || (typeof value === 'string' && value.trim() === '')) return null;
  return String(value).trim();
}, z.string().url('Image URL must be a valid URL').nullable().optional());

const listRestaurantsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
    search: z.string().trim().max(120).optional(),
    isOpen: optionalBooleanFromInput,
  }),
});

const createRestaurantSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Restaurant name is required' })
      .trim()
      .min(2, 'Restaurant name must be at least 2 characters')
      .max(120, 'Restaurant name must not exceed 120 characters'),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters')
      .optional(),
    address: z
      .string({ required_error: 'Restaurant address is required' })
      .trim()
      .min(5, 'Address must be at least 5 characters')
      .max(255, 'Address must not exceed 255 characters'),
    phone: z
      .string()
      .trim()
      .max(30, 'Phone number must not exceed 30 characters')
      .optional(),
    deliveryFee: z.coerce
      .number({ invalid_type_error: 'Delivery fee must be a number' })
      .min(0, 'Delivery fee cannot be negative')
      .max(1000000, 'Delivery fee is too large')
      .default(0),
    isOpen: optionalBooleanFromInput.default(true),
    imageUrl: optionalImageUrl,
    ownerId: z.string().trim().min(1).optional(),
  }),
});

const updateRestaurantSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Restaurant ID is required'),
  }),
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Restaurant name must be at least 2 characters')
      .max(120, 'Restaurant name must not exceed 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must not exceed 1000 characters')
      .nullable()
      .optional(),
    address: z
      .string()
      .trim()
      .min(5, 'Address must be at least 5 characters')
      .max(255, 'Address must not exceed 255 characters')
      .optional(),
    phone: z
      .string()
      .trim()
      .max(30, 'Phone number must not exceed 30 characters')
      .nullable()
      .optional(),
    deliveryFee: z.coerce
      .number({ invalid_type_error: 'Delivery fee must be a number' })
      .min(0, 'Delivery fee cannot be negative')
      .max(1000000, 'Delivery fee is too large')
      .optional(),
    isOpen: optionalBooleanFromInput,
    isActive: optionalBooleanFromInput,
    imageUrl: optionalImageUrl,
  }),
});

module.exports = {
  listRestaurantsSchema,
  createRestaurantSchema,
  updateRestaurantSchema,
  optionalBooleanFromInput,
  optionalImageUrl,
};
