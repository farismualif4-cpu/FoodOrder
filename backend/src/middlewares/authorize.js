const AppError = require('../utils/AppError');
const { normalizeRole } = require('../constants/roles');

function authorize(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map(normalizeRole);

  return function roleAuthorizationMiddleware(req, _res, next) {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const userRole = normalizeRole(req.user.role);
    if (!normalizedAllowed.includes(userRole)) {
      return next(
        new AppError(
          'You do not have permission to access this resource',
          403,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
}

module.exports = authorize;
