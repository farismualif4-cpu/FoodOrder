const express = require('express');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const { authRateLimiter } = require('../middlewares/rateLimiter');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const { loginSchema, registerSchema } = require('../validators/auth.validator');

const router = express.Router();

router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  authController.register
);
router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  authController.login
);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);

// Role-based access verification endpoints
router.get(
  '/admin-check',
  authenticate,
  authorize(ROLES.ADMIN),
  authController.checkAdminAccess
);
router.get(
  '/owner-check',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  authController.checkOwnerAccess
);

module.exports = router;
