const { z } = require('zod');
const {
  optionalBooleanFromInput,
  optionalImageUrl,
} = require('./restaurant.validator');

const listCategoriesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    search: z.string().trim().max(80).optional(),
    includeInactive: optionalBooleanFromInput,
  }),
});

const createCategorySchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Category name is required' })
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(80, 'Category name must not exceed 80 characters'),
    description: z
      .string()
      .trim()
      .max(500, 'Description must not exceed 500 characters')
      .optional(),
    imageUrl: optionalImageUrl,
    isActive: optionalBooleanFromInput.default(true),
  }),
});

const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Category ID is required'),
  }),
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(80, 'Category name must not exceed 80 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, 'Description must not exceed 500 characters')
      .nullable()
      .optional(),
    imageUrl: optionalImageUrl,
    isActive: optionalBooleanFromInput,
  }),
});

module.exports = {
  listCategoriesSchema,
  createCategorySchema,
  updateCategorySchema,
};
