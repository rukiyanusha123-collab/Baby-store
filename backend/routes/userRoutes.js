
const express = require('express');
const router = express.Router();

const {
  getMyProfile,
  getAllUsers
} = require('../controllers/userController');

const authMiddleware = require('../middlewares/authMiddleware');

router.get('/me', authMiddleware, getMyProfile);

router.get('/', authMiddleware, getAllUsers);

module.exports = router;
