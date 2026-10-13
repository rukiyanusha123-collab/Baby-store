
const express = require('express');
const router = express.Router();

const {
  placeOrder,
  getMyOrders,
  updateOrderStatus,
  getRevenue
} = require('../controllers/orderController');

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// Place Order
router.post('/', authMiddleware, placeOrder);

// Get User Orders
router.get('/', authMiddleware, getMyOrders);

// Revenue Data (Admin only)
router.get(
  '/revenue',
  authMiddleware,
  roleMiddleware('admin'),
  getRevenue
);

// Update Order Status (Admin only)
router.put(
  '/:id/status',
  authMiddleware,
  roleMiddleware('admin'),
  updateOrderStatus
);

module.exports = router;
