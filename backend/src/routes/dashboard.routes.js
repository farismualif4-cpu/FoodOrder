const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const {
  adminStatsQuerySchema,
  ownerStatsQuerySchema,
} = require('../validators/dashboard.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/owner',
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(ownerStatsQuerySchema),
  dashboardController.getOwnerStats
);

router.get(
  '/admin',
  authorize(ROLES.ADMIN),
  validate(adminStatsQuerySchema),
  dashboardController.getAdminStats
);

module.exports = router;
