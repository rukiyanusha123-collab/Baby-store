const express = require('express');
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');

const validate = require('../middlewares/validate');
const { productSchema } = require('../validations/productValidation');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// Create Product — Admin only
router.post(
  '/',
  authMiddleware,
  roleMiddleware('admin'),
  validate(productSchema),
  createProduct
);

// Get All Products — Supports backend filtering and sorting
router.get('/', getAllProducts);

// Get Single Product
router.get('/:id', getProductById);

// Update Product — Admin only
router.put(
  '/:id',
  authMiddleware,
  roleMiddleware('admin'),
  validate(productSchema),
  updateProduct
);

// Delete Product — Admin only
router.delete(
  '/:id',
  authMiddleware,
  roleMiddleware('admin'),
  deleteProduct
);

module.exports = router;