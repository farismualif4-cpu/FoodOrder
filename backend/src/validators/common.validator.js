const { z } = require('zod');

const idParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID is required'),
  }),
});

module.exports = {
  idParamSchema,
};
