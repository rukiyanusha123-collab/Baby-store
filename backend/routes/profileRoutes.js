
const express = require('express');
const router = express.Router();
const streamifier = require('streamifier');

const upload = require('../middlewares/uploadMiddleware');
const authMiddleware = require('../middlewares/authMiddleware');
const cloudinary = require('../config/cloudinary');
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

      // Upload original image to Cloudinary
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'bellaby/profiles',
            public_id: `profile-${req.user._id}-${Date.now()}`,
            resource_type: 'image',
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        streamifier
          .createReadStream(req.file.buffer)
          .pipe(uploadStream);
      });

      // Generate thumbnail URL
      const thumbnailUrl = cloudinary.url(uploadResult.public_id, {
        secure: true,
        transformation: [
          {
            width: 150,
            height: 150,
            crop: 'fill',
            gravity: 'face',
            quality: 'auto',
            fetch_format: 'auto',
          },
        ],
      });

      // Save original and thumbnail URLs in MongoDB
      const user = await User.findByIdAndUpdate(
        req.user._id,
        {
          profileImage: uploadResult.secure_url,
          profileImageThumbnail: thumbnailUrl,
        },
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
        message: 'Profile image and thumbnail uploaded successfully!',
        profileImage: user.profileImage,
        profileImageThumbnail: user.profileImageThumbnail,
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
