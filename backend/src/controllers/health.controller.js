const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const healthService = require('../services/health.service');

const getHealth = asyncHandler(async (_req, res) => {
  const health = await healthService.getHealthStatus();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'FoodOrder API is running',
    data: health,
  });
});

module.exports = {
  getHealth,
};
