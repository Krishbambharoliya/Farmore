import User from '../models/User.jsx';
import Product from '../models/Product.jsx';
import Order from '../models/Order.jsx';
import Bill from '../models/Bill.jsx';
import { sendNotification } from '../utils/notifier.jsx';

// @desc    Get Admin Panel Overview stats
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
export const getAdminStats = async (req, res) => {
  try {
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const totalBuyers = await User.countDocuments({ role: 'buyer' });
    const pendingFarmers = await User.countDocuments({ role: 'farmer', isVerified: false });
    const pendingBuyers = await User.countDocuments({ role: 'buyer', isVerified: false });

    const totalProducts = await Product.countDocuments();
    const pendingProducts = await Product.countDocuments({ status: 'pending' });

    const completedOrders = await Order.find({ orderStatus: 'completed' });
    const totalRevenue = completedOrders.reduce((acc, order) => acc + order.totalPrice, 0);
    const totalOrdersCount = await Order.countDocuments();

    // Aggregate crops by category for charts
    const categoryStats = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // Monthly orders aggregated summary
    const monthlyStats = await Order.aggregate([
      {
        $group: {
          _id: { $month: '$createdAt' },
          sales: { $sum: '$totalPrice' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        users: { totalFarmers, totalBuyers, pendingFarmers, pendingBuyers },
        products: { totalProducts, pendingProducts },
        transactions: { totalOrdersCount, completedOrdersCount: completedOrders.length, totalRevenue },
        categoryDistribution: categoryStats,
        monthlySales: monthlyStats,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or verify a registered User (Farmer / Buyer)
// @route   PUT /api/admin/users/:id/verify
// @access  Private (Admin)
export const verifyUser = async (req, res) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (action === 'approve') {
      user.isVerified = true;
      await user.save();

      await sendNotification({
        email: user.email,
        phone: user.phone,
        subject: 'Profile Approved by Administrator',
        message: `Dear ${user.name}, your account registration credentials has been approved by the Farmora Admin. You can now list crops or place orders!`,
      });

      return res.status(200).json({ success: true, message: 'User verified successfully', user });
    } else {
      // Rejecting User (disabling profile or deleting)
      await User.findByIdAndDelete(req.params.id);
      return res.status(200).json({ success: true, message: 'User rejected and profile removed' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or reject a crop listing
// @route   PUT /api/admin/products/:id/verify
// @access  Private (Admin)
export const verifyProduct = async (req, res) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    if (action === 'approve') {
      product.status = 'approved';
      await product.save();

      // Find farmer to alert
      const farmer = await User.findById(product.farmer);
      if (farmer) {
        await sendNotification({
          email: farmer.email,
          phone: farmer.phone,
          subject: 'Crop Listing Approved',
          message: `Your crop listing "${product.title}" has been reviewed and approved by the Farmora Administrator. Buyers can now discover and purchase it.`,
        });
      }

      res.status(200).json({ success: true, message: 'Product listing approved', product });
    } else {
      product.status = 'rejected';
      await product.save();
      res.status(200).json({ success: true, message: 'Product listing rejected', product });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get list of all pending registrations
// @route   GET /api/admin/users/pending
// @access  Private (Admin)
export const getPendingUsers = async (req, res) => {
  try {
    const users = await User.find({ isVerified: false, role: { $ne: 'admin' } }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get pending orders awaiting admin review
// @route   GET /api/admin/orders/pending
// @access  Private (Admin)
export const getPendingOrders = async (req, res) => {
  try {
    const orders = await Order.find({ orderStatus: 'pending' })
      .populate('buyer', 'name email companyName')
      .populate('farmer', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or reject a pending order
// @route   PUT /api/admin/orders/:id/verify
// @access  Private (Admin)
export const verifyOrder = async (req, res) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.orderStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot update order. Current status: ${order.orderStatus}`,
      });
    }

    if (action === 'approve') {
      order.orderStatus = 'approved';
      await order.save();

      const buyerUser = await User.findById(order.buyer);
      const farmerUser = await User.findById(order.farmer);

      if (buyerUser) {
        await sendNotification({
          email: buyerUser.email,
          phone: buyerUser.phone,
          subject: 'Order Approved by Administrator',
          message: `Your order for "${order.productTitle}" has been approved by the Farmora Admin. You may proceed with payment once the farmer confirms.`,
        });
      }

      if (farmerUser) {
        await sendNotification({
          email: farmerUser.email,
          phone: farmerUser.phone,
          subject: 'Order Approved by Administrator',
          message: `Order ${order._id.toString().substring(0, 8)} for "${order.productTitle}" was approved by the administrator.`,
        });
      }

      return res.status(200).json({ success: true, message: 'Order approved successfully', order });
    }

    order.orderStatus = 'cancelled';
    await order.save();
    return res.status(200).json({ success: true, message: 'Order rejected and cancelled', order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all PDF invoices issued
// @route   GET /api/admin/bills
// @access  Private (Admin)
export const getAllBills = async (req, res) => {
  try {
    const bills = await Bill.find()
      .populate('farmer', 'name email phone')
      .populate('buyer', 'name email phone companyName')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: bills.length, bills });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
