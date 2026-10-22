const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const placeOrder = async (req, res) => {
  let reservedProduct = null;
  let reservedQuantity = 0;

  try {
    const { shippingAddress, buyNow } = req.body;
    const userId = req.user.id || req.user._id;

    if (!shippingAddress || typeof shippingAddress !== 'string') {
      return res.status(400).json({
        message: 'Please provide a valid shipping address',
      });
    }

    // Never order the entire cart automatically.
    if (!buyNow || !buyNow.productId) {
      return res.status(400).json({
        message: 'Please select one product to order',
      });
    }

    const { productId } = buyNow;
    const quantity = Number(buyNow.quantity);

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        message: 'Invalid product ID',
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: 'Please select a valid quantity',
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        message: 'Product not found or unavailable',
      });
    }

    if (Number(product.stock) < quantity) {
      return res.status(400).json({
        message: 'Not enough stock available',
      });
    }

    // Reduce stock only for the selected product.
    reservedProduct = await Product.findOneAndUpdate(
      {
        _id: productId,
        isActive: true,
        stock: { $gte: quantity },
      },
      {
        $inc: { stock: -quantity },
      },
      { new: true }
    );

    if (!reservedProduct) {
      return res.status(400).json({
        message: 'Stock is no longer available. Please try again.',
      });
    }

    reservedQuantity = quantity;

    const order = await Order.create({
      user: userId,
      items: [
        {
          product: product._id,
          quantity,
          price: product.price,
        },
      ],
      totalAmount: Number(product.price) * quantity,
      shippingAddress: shippingAddress.trim(),
    });

    // Remove only the ordered product from this user's cart.
    // Other cart products remain untouched.
    try {
      const cart = await Cart.findOne({ user: userId });

      if (cart) {
        cart.items = cart.items.filter((item) => {
          const cartProductId =
            item.product?._id || item.product;

          return String(cartProductId) !== String(productId);
        });

        await cart.save();
      }
    } catch (cartError) {
      console.error('Cart update after order:', cartError.message);
    }

    return res.status(201).json({
      message: 'Order placed successfully',
      order,
    });
  } catch (error) {
    // Restore stock if order creation fails.
    if (reservedProduct && reservedQuantity > 0) {
      try {
        await Product.findByIdAndUpdate(reservedProduct._id, {
          $inc: { stock: reservedQuantity },
        });
      } catch (stockError) {
        console.error('Stock restoration failed:', stockError.message);
      }
    }

    console.error('Place order error:', error);

    return res.status(500).json({
      message: 'Unable to place order',
      error: error.message,
    });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const orders = await Order.find({ user: userId })
      .populate('items.product')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: 'Orders fetched successfully',
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Unable to fetch orders',
      error: error.message,
    });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      'Pending',
      'Processing',
      'Shipped',
      'Delivered',
      'Cancelled',
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid order status',
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        message: 'Order not found',
      });
    }

    return res.status(200).json({
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Unable to update order status',
      error: error.message,
    });
  }
};

const getRevenue = async (req, res) => {
  try {
    const result = await Order.aggregate([
      { $match: { status: 'Delivered' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          totalRevenue: 1,
          totalOrders: 1,
        },
      },
    ]);

    return res.status(200).json({
      totalRevenue: result[0]?.totalRevenue || 0,
      totalOrders: result[0]?.totalOrders || 0,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Unable to calculate revenue',
      error: error.message,
    });
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  updateOrderStatus,
  getRevenue,
};