const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const restaurantRoutes = require('./restaurant.routes');
const categoryRoutes = require('./category.routes');
const menuRoutes = require('./menu.routes');
const cartRoutes = require('./cart.routes');
const orderRoutes = require('./order.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/restaurants', restaurantRoutes);
router.use('/categories', categoryRoutes);
router.use('/menus', menuRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);

module.exports = router;
