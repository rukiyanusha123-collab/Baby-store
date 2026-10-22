
const User = require('../models/User');

// Get my profile
const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

// Update my profile
const updateMyProfile = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      house,
      street,
      city,
      district,
      state,
      pincode,
      address,
    } = req.body;

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return res.status(400).json({
        message: 'Name cannot be empty',
      });
    }

    if (phone !== undefined && typeof phone !== 'string') {
      return res.status(400).json({
        message: 'Phone number must be a string',
      });
    }

    if (
      pincode !== undefined &&
      String(pincode).trim() !== '' &&
      !/^\d{6}$/.test(String(pincode).trim())
    ) {
      return res.status(400).json({
        message: 'Please enter a valid 6-digit PIN code',
      });
    }

    const updates = {};

    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();

    if (house !== undefined) updates.house = String(house).trim();
    if (street !== undefined) updates.street = String(street).trim();
    if (city !== undefined) updates.city = String(city).trim();
    if (district !== undefined) updates.district = String(district).trim();
    if (state !== undefined) updates.state = String(state).trim();
    if (pincode !== undefined) updates.pincode = String(pincode).trim();

    if (address !== undefined) {
      updates.address = String(address).trim();
    } else if (
      house !== undefined ||
      street !== undefined ||
      city !== undefined ||
      district !== undefined ||
      state !== undefined ||
      pincode !== undefined
    ) {
      updates.address = [
        updates.house ?? '',
        updates.street ?? '',
        updates.city ?? '',
        updates.district ?? '',
        updates.state ?? '',
        updates.pincode ?? '',
      ]
        .filter(Boolean)
        .join(', ');
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    res.status(200).json({
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

// Get all users
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password');

    res.status(200).json({
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};

// Get one user by ID
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getUserById,
};
