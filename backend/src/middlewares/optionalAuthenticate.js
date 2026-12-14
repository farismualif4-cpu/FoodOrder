const { prisma } = require('../config/database');
const { verifyAccessToken } = require('../utils/jwt');

const OPTIONAL_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
};

async function optionalAuthenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = verifyAccessToken(token);
    if (!decoded || !decoded.sub) {
      req.user = null;
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: OPTIONAL_USER_SELECT,
    });

    req.user = user && user.isActive ? user : null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

module.exports = optionalAuthenticate;
