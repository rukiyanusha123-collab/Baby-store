
const express = require('express');
const router = express.Router();

const { getMyProfile } = require('../controllers/userController');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/me', authMiddleware, getMyProfile);

module.exports = router;
