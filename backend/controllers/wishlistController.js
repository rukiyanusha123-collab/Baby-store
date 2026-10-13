const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Get Wishlist
const getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({
      user: req.user.id
    }).populate('products');

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user.id,
        products: []
      });
    }

    res.status(200).json({ wishlist });
  } catch (error) {
    next(error);
  }
};

// Add Product to Wishlist
const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        message: 'Active product not found'
      });
    }

    let wishlist = await Wishlist.findOne({
      user: req.user.id
    });

    if (!wishlist) {
      wishlist = new Wishlist({
        user: req.user.id,
        products: []
      });
    }

    const alreadyExists = wishlist.products.some(
      id => id.toString() === productId
    );

    if (alreadyExists) {
      return res.status(400).json({
        message: 'Product already in wishlist'
      });
    }

    wishlist.products.push(product._id);
    await wishlist.save();

    res.status(200).json({
      message: 'Product added to wishlist',
      wishlist
    });
  } catch (error) {
    next(error);
  }
};

// Remove Product from Wishlist
const removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: 'Invalid product ID'
      });
    }

    const wishlist = await Wishlist.findOne({
      user: req.user.id
    });

    if (!wishlist) {
      return res.status(404).json({
        message: 'Wishlist not found'
      });
    }

    const productExists = wishlist.products.some(
      id => id.toString() === productId
    );

    if (!productExists) {
      return res.status(404).json({
        message: 'Product not found in wishlist'
      });
    }

    wishlist.products = wishlist.products.filter(
      id => id.toString() !== productId
    );

    await wishlist.save();

    res.status(200).json({
      message: 'Product removed from wishlist',
      wishlist
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist
};