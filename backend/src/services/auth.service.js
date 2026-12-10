const bcrypt = require('bcrypt');
const { prisma } = require('../config/database');
const { ROLES } = require('../constants/roles');
const AppError = require('../utils/AppError');
const { signAccessToken } = require('../utils/jwt');

const SALT_ROUNDS = 10;

const SAFE_USER_SELECT = {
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

function toSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    address: user.address,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function registerCustomer({ name, email, password, phone, address }) {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError(
      'An account with this email already exists',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Public registration always creates CUSTOMER regardless of any extra fields
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: ROLES.CUSTOMER,
      phone: phone || null,
      address: address || null,
    },
    select: SAFE_USER_SELECT,
  });

  const token = signAccessToken({ sub: user.id, role: user.role });

  return { user, token };
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('User account is deactivated', 403, 'ACCOUNT_DISABLED');
  }

  const safeUser = toSafeUser(user);
  const token = signAccessToken({ sub: safeUser.id, role: safeUser.role });

  return { user: safeUser, token };
}

async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  return user;
}

module.exports = {
  SAFE_USER_SELECT,
  registerCustomer,
  loginUser,
  getCurrentUser,
};
