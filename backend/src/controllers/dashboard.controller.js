const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const dashboardService = require('../services/dashboard.service');

const getOwnerStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getOwnerDashboardStats(req.user, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Owner dashboard statistics retrieved successfully',
    data: stats,
  });
});

const getAdminStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getAdminDashboardStats(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin dashboard statistics retrieved successfully',
    data: stats,
  });
});

module.exports = {
  getOwnerStats,
  getAdminStats,
};
