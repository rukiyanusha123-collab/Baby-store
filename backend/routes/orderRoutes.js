const express = require('express');
const router = express.Router();
const {
  placeOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  getRevenue,
  getOrderAnalytics,
} = require('../controllers/orderController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.post('/', authMiddleware, placeOrder);
router.get('/', authMiddleware, getMyOrders);

router.get(
  '/admin/all',
  authMiddleware,
  roleMiddleware('admin'),
  getAllOrders
);

router.get(
  '/revenue',
  authMiddleware,
  roleMiddleware('admin'),
  getRevenue
);

router.get(
  '/analytics',
  authMiddleware,
  roleMiddleware('admin'),
  getOrderAnalytics
);

router.put(
  '/:id/status',
  authMiddleware,
  roleMiddleware('admin'),
  updateOrderStatus
);

module.exports = router;