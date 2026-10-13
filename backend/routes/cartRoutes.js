
const express = require('express');
const router = express.Router();

const {
  addToCart,
  getCart,
  removeFromCart,
  updateCartQuantity
} = require('../controllers/cartController');

const authMiddleware = require('../middlewares/authMiddleware');

// Add Product to Cart
router.post('/', authMiddleware, addToCart);

// Get Cart
router.get('/', authMiddleware, getCart);

// Remove Product from Cart
router.delete('/:productId', authMiddleware, removeFromCart);

// Update Cart Product Quantity
router.put('/:productId', authMiddleware, updateCartQuantity);

module.exports = router;
