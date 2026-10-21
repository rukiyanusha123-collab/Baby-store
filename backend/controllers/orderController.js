const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Place Order
const placeOrder = async (req, res, next) => {
  try {
    const { shippingAddress, buyNow } = req.body;

    if (
      typeof shippingAddress !== 'string' ||
      !shippingAddress.trim()
    ) {
      return res.status(400).json({
        message: 'Shipping address is required'
      });
    }

    let orderItems = [];
    let totalAmount = 0;
    let cart = null;
    let buyNowProductId = null;

    // Buy Now: Order only the selected product
    if (buyNow) {
      const { productId, quantity = 1 } = buyNow;

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
          message: 'Invalid product ID'
        });
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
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
          message: 'Product not found or unavailable'
        });
      }

      if (quantity > product.stock) {
        return res.status(400).json({
          message: 'Insufficient stock',
          availableStock: product.stock
        });
      }

      orderItems.push({
        product: product._id,
        quantity,
        price: product.price
      });

      totalAmount = product.price * quantity;
      buyNowProductId = product._id;
    } else {
      // Cart Checkout: Order all cart products
      cart = await Cart.findOne({ user: req.user.id })
        .populate('items.product');

      if (!cart || cart.items.length === 0) {
        return res.status(400).json({
          message: 'Cart is empty'
        });
      }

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

        orderItems.push({
          product: product._id,
          quantity: item.quantity,
          price: product.price
        });

        totalAmount += product.price * item.quantity;
      }
    }

    // Reserve stock safely
    const updatedProducts = [];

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
        // Restore stock already reduced during this request
        for (const updated of updatedProducts) {
          await Product.findByIdAndUpdate(updated.productId, {
            $inc: { stock: updated.quantity }
          });
        }

        return res.status(409).json({
          message: 'Stock changed. Please try again.'
        });
      }

      updatedProducts.push({
        productId: item.product,
        quantity: item.quantity
      });
    }

    let order;

    try {
      order = await Order.create({
        user: req.user.id,
        items: orderItems,
        totalAmount,
        shippingAddress: shippingAddress.trim()
      });
    } catch (error) {
      // Restore stock if order creation fails
      for (const updated of updatedProducts) {
        await Product.findByIdAndUpdate(updated.productId, {
          $inc: { stock: updated.quantity }
        });
      }

      throw error;
    }

    // Clear relevant cart items only after order creation succeeds
    if (cart) {
      cart.items = [];
      await cart.save();
    } else if (buyNowProductId) {
      const userCart = await Cart.findOne({ user: req.user.id });

      if (userCart) {
        userCart.items = userCart.items.filter(
          (item) =>
            String(item.product) !== String(buyNowProductId)
        );

        await userCart.save();
      }
    }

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