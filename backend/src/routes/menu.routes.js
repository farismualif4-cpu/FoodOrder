const express = require('express');
const menuController = require('../controllers/menu.controller');
const authenticate = require('../middlewares/authenticate');
const optionalAuthenticate = require('../middlewares/optionalAuthenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { uploadSingleImage } = require('../middlewares/upload');
const { ROLES } = require('../constants/roles');
const { idParamSchema } = require('../validators/common.validator');
const {
  createMenuSchema,
  listMenusSchema,
  updateAvailabilitySchema,
  updateMenuSchema,
} = require('../validators/menu.validator');

const router = express.Router();

router.get('/', validate(listMenusSchema), menuController.listMenus);
router.get(
  '/my',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(listMenusSchema),
  menuController.listMyMenus
);
router.get('/:id', optionalAuthenticate, validate(idParamSchema), menuController.getMenuById);

router.post(
  '/upload-image',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  uploadSingleImage,
  menuController.uploadMenuImage
);

router.post(
  '/',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  uploadSingleImage,
  validate(createMenuSchema),
  menuController.createMenu
);
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  uploadSingleImage,
  validate(updateMenuSchema),
  menuController.updateMenu
);
router.patch(
  '/:id/availability',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(updateAvailabilitySchema),
  menuController.updateMenuAvailability
);
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(idParamSchema),
  menuController.deleteMenu
);

module.exports = router;
