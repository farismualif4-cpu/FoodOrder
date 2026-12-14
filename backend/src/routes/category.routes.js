const express = require('express');
const categoryController = require('../controllers/category.controller');
const authenticate = require('../middlewares/authenticate');
const optionalAuthenticate = require('../middlewares/optionalAuthenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const { idParamSchema } = require('../validators/common.validator');
const {
  createCategorySchema,
  listCategoriesSchema,
  updateCategorySchema,
} = require('../validators/category.validator');

const router = express.Router();

router.get(
  '/',
  optionalAuthenticate,
  validate(listCategoriesSchema),
  categoryController.listCategories
);
router.get('/:id', validate(idParamSchema), categoryController.getCategoryById);

router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(createCategorySchema),
  categoryController.createCategory
);
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(idParamSchema),
  categoryController.deleteCategory
);

module.exports = router;
