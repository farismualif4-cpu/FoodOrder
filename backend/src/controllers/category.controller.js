const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const categoryService = require('../services/category.service');
const { ROLES, normalizeRole } = require('../constants/roles');

const listCategories = asyncHandler(async (req, res) => {
  const isAdmin = normalizeRole(req.user?.role) === ROLES.ADMIN;
  const result = await categoryService.listCategories({
    ...req.query,
    includeInactive: isAdmin ? Boolean(req.query.includeInactive) : false,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Categories retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getCategoryById = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryById(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category retrieved successfully',
    data: category,
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created successfully',
    data: category,
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category updated successfully',
    data: category,
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const result = await categoryService.deleteCategory(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category deleted successfully',
    data: result,
  });
});

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
