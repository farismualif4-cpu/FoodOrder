const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.registerCustomer(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginUser(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: { user, token },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user profile retrieved',
    data: { user },
  });
});

const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
    data: null,
  });
});

const checkAdminAccess = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin access verified',
    data: {
      userId: req.user.id,
      role: req.user.role,
    },
  });
});

const checkOwnerAccess = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Owner access verified',
    data: {
      userId: req.user.id,
      role: req.user.role,
    },
  });
});

module.exports = {
  register,
  login,
  getMe,
  logout,
  checkAdminAccess,
  checkOwnerAccess,
};
