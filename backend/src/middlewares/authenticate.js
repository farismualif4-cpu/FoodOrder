const { prisma } = require('../config/database');
const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/jwt');

const AUTH_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  address: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

async function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Authentication token is required', 401, 'UNAUTHORIZED')
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new AppError('Authentication token is required', 401, 'UNAUTHORIZED')
    );
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    return next(
      new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN')
    );
  }

  if (!decoded || !decoded.sub) {
    return next(
      new AppError('Invalid authentication token payload', 401, 'INVALID_TOKEN')
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: AUTH_USER_SELECT,
    });

    if (!user) {
      return next(
        new AppError('User for this token no longer exists', 401, 'INVALID_TOKEN')
      );
    }

    if (!user.isActive) {
      return next(
        new AppError('User account is deactivated', 403, 'ACCOUNT_DISABLED')
      );
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = authenticate;
