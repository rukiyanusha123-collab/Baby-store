
const express = require('express');
const router = express.Router();

const {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getUserById,
  toggleUserBlock,
} = require('../controllers/userController');

const authMiddleware = require('../middlewares/authMiddleware');

// Get my profile
router.get('/me', authMiddleware, getMyProfile);

// Update my profile
router.patch('/me', authMiddleware, updateMyProfile);

// Get all users
router.get('/', authMiddleware, getAllUsers);

// Block or unblock a user
router.patch('/:id/block', authMiddleware, toggleUserBlock);

// Get one user by ID
router.get('/:id', authMiddleware, getUserById);

module.exports = router;
