const Cart = require('../models/Cart');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Add Product to Cart
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const requestedQuantity = quantity === undefined ? 1 : quantity;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: 'Invalid product ID'
      });
    }

    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
      return res.status(400).json({
        message: 'Quantity must be a positive integer'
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

    let cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      cart = new Cart({
        user: req.user.id,
        items: []
      });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );

    const newQuantity = existingItem
      ? existingItem.quantity + requestedQuantity
      : requestedQuantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({
        message: 'Insufficient stock',
        availableStock: product.stock,
        currentCartQuantity: existingItem ? existingItem.quantity : 0
      });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        product: productId,
        quantity: requestedQuantity
      });
    }

    await cart.save();

    return res.status(200).json({
      message: 'Product added to cart successfully',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// Get Logged-in User's Cart
const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.product');

    if (!cart) {
      return res.status(404).json({
        message: 'Cart not found'
      });
    }

    // Ignore products that were deleted or deactivated
    const validItems = cart.items.filter(
      (item) => item.product && item.product.isActive
    );

    const totalPrice = validItems.reduce((total, item) => {
      return total + item.product.price * item.quantity;
    }, 0);

    return res.status(200).json({
      message: 'Cart fetched successfully',
      cart,
      totalPrice
    });
  } catch (error) {
    next(error);
  }
};

// Remove Product from Cart
const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: 'Invalid product ID'
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        message: 'Cart not found'
      });
    }

    const itemExists = cart.items.some(
      (item) => item.product.toString() === productId
    );

    if (!itemExists) {
      return res.status(404).json({
        message: 'Product not found in cart'
      });
    }

    cart.items = cart.items.filter(
      (item) => item.product.toString() !== productId
    );

    await cart.save();

    return res.status(200).json({
      message: 'Product removed from cart successfully',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// Update Cart Product Quantity
const updateCartQuantity = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: 'Invalid product ID'
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: 'Quantity must be a positive integer'
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        message: 'Cart not found'
      });
    }

    const item = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (!item) {
      return res.status(404).json({
        message: 'Product not found in cart'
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

    if (quantity > product.stock) {
      return res.status(400).json({
        message: 'Insufficient stock',
        availableStock: product.stock
      });
    }

    item.quantity = quantity;

    await cart.save();

    return res.status(200).json({
      message: 'Cart quantity updated successfully',
      cart
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addToCart,
  getCart,
  removeFromCart,
  updateCartQuantity
};