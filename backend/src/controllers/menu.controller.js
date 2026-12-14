const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const menuService = require('../services/menu.service');
const uploadService = require('../services/upload.service');
const AppError = require('../utils/AppError');
const { ROLES, normalizeRole } = require('../constants/roles');

const listMenus = asyncHandler(async (req, res) => {
  const result = await menuService.listMenuItems(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Menu items retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const listMyMenus = asyncHandler(async (req, res) => {
  const isAdmin = normalizeRole(req.user.role) === ROLES.ADMIN;
  const result = await menuService.listMenuItems({
    ...req.query,
    ...(isAdmin ? {} : { ownerId: req.user.id }),
    includeInactiveRestaurants: true,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Managed menu items retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getMenuById = asyncHandler(async (req, res) => {
  const item = await menuService.getMenuItemById(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Menu item retrieved successfully',
    data: item,
  });
});

const uploadMenuImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an image file under field "image"', 400, 'FILE_REQUIRED');
  }

  const result = await uploadService.uploadImageBuffer(req.file.buffer, {
    folder: 'foodorder/menus',
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Menu image uploaded successfully',
    data: result,
  });
});

const createMenu = asyncHandler(async (req, res) => {
  const item = await menuService.createMenuItem(req.body, req.file, req.user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Menu item created successfully',
    data: item,
  });
});

const updateMenu = asyncHandler(async (req, res) => {
  const item = await menuService.updateMenuItem(
    req.params.id,
    req.body,
    req.file,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Menu item updated successfully',
    data: item,
  });
});

const updateMenuAvailability = asyncHandler(async (req, res) => {
  const item = await menuService.updateMenuAvailability(
    req.params.id,
    req.body.isAvailable,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Menu availability updated successfully',
    data: item,
  });
});

const deleteMenu = asyncHandler(async (req, res) => {
  const result = await menuService.deleteMenuItem(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Menu item deleted successfully',
    data: result,
  });
});

module.exports = {
  listMenus,
  listMyMenus,
  getMenuById,
  uploadMenuImage,
  createMenu,
  updateMenu,
  updateMenuAvailability,
  deleteMenu,
};
