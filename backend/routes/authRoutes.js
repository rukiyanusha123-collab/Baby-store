const express = require('express');
const router = express.Router();

const { register, login } = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validate');

const {
  registerSchema,
  loginSchema
} = require('../validations/authValidation');

// Register
router.post('/register', validate(registerSchema), register);

// Login
router.post('/login', validate(loginSchema), login);

// Get authenticated user details from JWT
router.get('/profile', authMiddleware, (req, res) => {
  res.json({
    message: 'Profile accessed successfully',
    user: req.user
  });
});

// Admin-only test route
router.get(
  '/admin-test',
  authMiddleware,
  roleMiddleware('admin'),
  (req, res) => {
    res.json({
      message: 'Welcome Admin!'
    });
  }
);

module.exports = router;