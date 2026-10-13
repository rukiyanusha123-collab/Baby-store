const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Place Order
const placeOrder = async (req, res, next) => {
  try {
    const { shippingAddress } = req.body;

    if (
      typeof shippingAddress !== 'string' ||
      !shippingAddress.trim()
    ) {
      return res.status(400).json({
        message: 'Shipping address is required'
      });
    }

    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.product');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        message: 'Cart is empty'
      });
    }

    let totalAmount = 0;
    const orderItems = [];

    // Check product availability and stock
    for (const item of cart.items) {
      const product = item.product;

      if (!product || !product.isActive) {
        return res.status(400).json({
          message: 'A product in your cart is unavailable'
        });
      }

      if (item.quantity > product.stock) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}`,
          availableStock: product.stock
        });
      }

      const price = product.price;

      totalAmount += price * item.quantity;

      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price
      });
    }

    // Reduce stock only when enough stock is still available
    for (const item of orderItems) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity }
        },
        {
          $inc: { stock: -item.quantity }
        },
        {
          new: true
        }
      );

      if (!updatedProduct) {
        return res.status(409).json({
          message: 'Stock changed while placing your order. Please check your cart and try again.'
        });
      }
    }

    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      totalAmount,
      shippingAddress: shippingAddress.trim()
    });

    cart.items = [];
    await cart.save();

    return res.status(201).json({
      message: 'Order placed successfully',
      order
    });
  } catch (error) {
    next(error);
  }
};

// Get User Orders
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate('items.product');

    return res.status(200).json({
      message: 'Orders fetched successfully',
      orders
    });
  } catch (error) {
    next(error);
  }
};

// Update Order Status (Admin)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    const allowedStatuses = [
      'Pending',
      'Processing',
      'Shipped',
      'Delivered',
      'Cancelled'
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid order status'
      });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        message: 'Order not found'
      });
    }

    return res.status(200).json({
      message: 'Order status updated successfully',
      order
    });
  } catch (error) {
    next(error);
  }
};

// Get Revenue (Admin)
const getRevenue = async (req, res, next) => {
  try {
    const result = await Order.aggregate([
      {
        $match: {
          status: 'Delivered'
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    return res.status(200).json({
      totalRevenue: result.length ? result[0].totalRevenue : 0,
      totalOrders: result.length ? result[0].totalOrders : 0
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  updateOrderStatus,
  getRevenue
};