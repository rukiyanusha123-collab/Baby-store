const express = require('express');
const router = express.Router();

const upload = require('../middlewares/uploadMiddleware');
const authMiddleware = require('../middlewares/authMiddleware');
const User = require('../models/User');

router.post(
  '/upload',
  authMiddleware,
  upload.single('profileImage'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please select a profile image.',
        });
      }

      const profileImage = `/uploads/profiles/${req.file.filename}`;

      const user = await User.findByIdAndUpdate(
        req.user._id,
        { profileImage },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found.',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Profile image uploaded successfully!',
        profileImage: user.profileImage,
        user,
      });
    } catch (error) {
      console.error('Profile image upload error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to upload profile image.',
      });
    }
  }
);

module.exports = router;