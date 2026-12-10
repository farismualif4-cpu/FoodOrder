const { z } = require('zod');

const PERIOD_VALUES = ['7d', '30d', '90d', 'all'];

const ownerStatsQuerySchema = z.object({
  query: z.object({
    period: z.enum(PERIOD_VALUES).default('30d'),
    restaurantId: z.string().trim().min(1).optional(),
  }),
});

const adminStatsQuerySchema = z.object({
  query: z.object({
    period: z.enum(PERIOD_VALUES).default('30d'),
  }),
});

module.exports = {
  PERIOD_VALUES,
  ownerStatsQuerySchema,
  adminStatsQuerySchema,
};
