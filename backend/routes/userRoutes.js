
const express = require('express');
const router = express.Router();

const {
  getMyProfile,
  getAllUsers,
  getUserById
} = require('../controllers/userController');

const authMiddleware = require('../middlewares/authMiddleware');

// Get my profile
router.get('/me', authMiddleware, getMyProfile);

// Get all users
router.get('/', authMiddleware, getAllUsers);

// Get one user by ID
router.get('/:id', authMiddleware, getUserById);

module.exports = router;
