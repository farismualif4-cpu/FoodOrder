const express = require('express');
const restaurantController = require('../controllers/restaurant.controller');
const authenticate = require('../middlewares/authenticate');
const optionalAuthenticate = require('../middlewares/optionalAuthenticate');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { ROLES } = require('../constants/roles');
const { idParamSchema } = require('../validators/common.validator');
const {
  createRestaurantSchema,
  listRestaurantsSchema,
  updateRestaurantSchema,
} = require('../validators/restaurant.validator');

const router = express.Router();

router.get(
  '/',
  validate(listRestaurantsSchema),
  restaurantController.listRestaurants
);
router.get(
  '/my',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(listRestaurantsSchema),
  restaurantController.listMyRestaurants
);
router.get(
  '/:id',
  optionalAuthenticate,
  validate(idParamSchema),
  restaurantController.getRestaurantById
);

router.post(
  '/',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(createRestaurantSchema),
  restaurantController.createRestaurant
);
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(updateRestaurantSchema),
  restaurantController.updateRestaurant
);
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.OWNER, ROLES.ADMIN),
  validate(idParamSchema),
  restaurantController.deleteRestaurant
);

module.exports = router;
