const express = require('express');
const router = express.Router();

const {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getUserById,
} = require('../controllers/userController');

const authMiddleware = require('../middlewares/authMiddleware');

// Get my profile
router.get('/me', authMiddleware, getMyProfile);


// Update my profile
router.patch('/me', authMiddleware, updateMyProfile);

// Get all users
router.get('/', authMiddleware, getAllUsers);

// Get one user by ID
router.get('/:id', authMiddleware, getUserById);

module.exports = router;