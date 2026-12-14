const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const restaurantService = require('../services/restaurant.service');
const { ROLES, normalizeRole } = require('../constants/roles');

const listRestaurants = asyncHandler(async (req, res) => {
  const result = await restaurantService.listRestaurants(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Restaurants retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const listMyRestaurants = asyncHandler(async (req, res) => {
  const isAdmin = normalizeRole(req.user.role) === ROLES.ADMIN;
  const result = await restaurantService.listRestaurants({
    ...req.query,
    ...(isAdmin ? {} : { ownerId: req.user.id }),
    includeInactive: true,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Managed restaurants retrieved successfully',
    data: result.items,
    meta: result.meta,
  });
});

const getRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.getRestaurantByIdOrSlug(
    req.params.id,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Restaurant retrieved successfully',
    data: restaurant,
  });
});

const createRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.createRestaurant(req.body, req.user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Restaurant created successfully',
    data: restaurant,
  });
});

const updateRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.updateRestaurant(
    req.params.id,
    req.body,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Restaurant updated successfully',
    data: restaurant,
  });
});

const deleteRestaurant = asyncHandler(async (req, res) => {
  const result = await restaurantService.deleteRestaurant(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: result.deactivated
      ? 'Restaurant deactivated because it has existing orders'
      : 'Restaurant deleted successfully',
    data: result,
  });
});

module.exports = {
  listRestaurants,
  listMyRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
};
