import Order from '../models/Order.jsx';
import Product from '../models/Product.jsx';
import Bill from '../models/Bill.jsx';
import User from '../models/User.jsx';
import { generateInvoicePDF } from '../utils/pdfGenerator.jsx';
import { sendNotification } from '../utils/notifier.jsx';

// @desc    Create a new crop order
// @route   POST /api/orders
// @access  Private (Buyer)
export const createOrder = async (req, res) => {
  try {
    const { productId, quantityOrdered, state, district, village, pincode } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    if (product.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'This crop listing is not yet approved by the administrator' });
    }

    if (product.quantity < quantityOrdered) {
      return res.status(400).json({ success: false, message: `Insufficient quantity available. Current stock: ${product.quantity} ${product.unit}` });
    }

    const farmerUser = await User.findById(product.farmer);
    if (!farmerUser) {
      return res.status(404).json({ success: false, message: 'Farmer account not found' });
    }

    const totalPrice = product.price * quantityOrdered;

    const order = await Order.create({
      buyer: req.user._id,
      buyerName: req.user.name,
      farmer: product.farmer,
      farmerName: product.farmerName,
      product: product._id,
      productTitle: product.title,
      quantityOrdered: Number(quantityOrdered),
      totalPrice,
      deliveryAddress: {
        state: state || req.user.address.state,
        district: district || req.user.address.district,
        village: village || req.user.address.village,
        pincode: pincode || req.user.address.pincode,
      },
      orderStatus: 'pending',
      paymentStatus: 'pending',
    });

    // Notify farmer
    await sendNotification({
      email: farmerUser.email,
      phone: farmerUser.phone,
      subject: 'New Order Received',
      message: `Hello ${farmerUser.name}, you have received a new order for ${quantityOrdered} ${product.unit} of "${product.title}" from Buyer ${req.user.name}. Please approve it to proceed.`,
    });

    res.status(201).json({ success: true, message: 'Order submitted! Awaiting Farmer acceptance.', order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Accept/Approve a buyer's order
// @route   PUT /api/orders/:id/approve
// @access  Private (Farmer)
export const approveOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Verify ownership
    if (order.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to approve this order' });
    }

    if (order.orderStatus !== 'pending') {
      return res.status(400).json({ success: false, message: `Cannot approve order. Current status: ${order.orderStatus}` });
    }

    order.orderStatus = 'approved';
    await order.save();

    // Notify Buyer
    const buyerUser = await User.findById(order.buyer);
    if (buyerUser) {
      await sendNotification({
        email: buyerUser.email,
        phone: buyerUser.phone,
        subject: 'Order Approved by Farmer',
        message: `Your order for "${order.productTitle}" has been approved by Farmer ${req.user.name}. Chat is now unlocked, and you can make the payment to start dispatching.`,
      });
    }

    res.status(200).json({ success: true, message: 'Order approved. Awaiting payment from buyer.', order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Process simulated payment and generate PDF bill
// @route   POST /api/orders/:id/pay
// @access  Private (Buyer)
export const payOrder = async (req, res) => {
  try {
    const { paymentRef } = req.body;
    if (!paymentRef) {
      return res.status(400).json({ success: false, message: 'Payment transaction reference required' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (order.orderStatus !== 'approved') {
      return res.status(400).json({ success: false, message: `Cannot pay. Order is in state: ${order.orderStatus}` });
    }

    // Update order status
    order.orderStatus = 'paid';
    order.paymentStatus = 'paid';
    await order.save();

    // Deduct stock quantity from product
    const product = await Product.findById(order.product);
    if (product) {
      product.quantity = Math.max(0, product.quantity - order.quantityOrdered);
      await product.save();
    }

    // Fetch related users to compile invoice
    const farmer = await User.findById(order.farmer);
    const buyer = req.user;

    // Calculate tax accounting
    const subTotal = order.totalPrice;
    const gstRate = 5; // 5% GST
    const gstAmount = Math.round(subTotal * (gstRate / 100));
    const grandTotal = subTotal + gstAmount;
    const billNumber = 'FMR-' + Date.now().toString().slice(-8);

    // Create Invoice DB Entry
    const bill = await Bill.create({
      order: order._id,
      billNumber,
      farmer: order.farmer,
      buyer: order.buyer,
      subTotal,
      gstRate,
      gstAmount,
      grandTotal,
      paymentRef,
    });

    // Compile dynamic PDF Invoice
    const invoicePath = await generateInvoicePDF(bill, order, farmer, buyer);
    bill.invoicePath = invoicePath;
    await bill.save();

    // Send notifications to both parties
    await sendNotification({
      email: farmer.email,
      phone: farmer.phone,
      subject: 'Order Paid & Confirmed',
      message: `Buyer ${buyer.name} has paid for Order ${order._id.toString().substring(0, 8)}. Please arrange shipping.`,
    });

    await sendNotification({
      email: buyer.email,
      phone: buyer.phone,
      subject: 'Order Payment Confirmed',
      message: `Payment confirmed for your crop order! You can download your GST Tax Invoice ${billNumber} from your dashboard.`,
    });

    res.status(200).json({
      success: true,
      message: 'Payment simulated successfully! Invoice bill generated.',
      order,
      bill,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update shipping status to In Transit
// @route   PUT /api/orders/:id/ship
// @access  Private (Farmer)
export const shipOrder = async (req, res) => {
  try {
    const { trackingNumber } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (order.orderStatus !== 'paid') {
      return res.status(400).json({ success: false, message: 'Order must be paid before shipping' });
    }

    order.orderStatus = 'in_transit';
    order.trackingNumber = trackingNumber || `FMRTRK-${Date.now().toString().slice(-6)}`;
    await order.save();

    // Notify Buyer
    const buyerUser = await User.findById(order.buyer);
    if (buyerUser) {
      await sendNotification({
        email: buyerUser.email,
        phone: buyerUser.phone,
        subject: 'Crops In Transit / Shipped',
        message: `Your crops are on the way! Tracking code: ${order.trackingNumber}`,
      });
    }

    res.status(200).json({ success: true, message: 'Order updated to in transit', order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark order delivered and completed
// @route   PUT /api/orders/:id/complete
// @access  Private (Buyer)
export const completeOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    order.orderStatus = 'completed';
    await order.save();

    // Notify Farmer
    const farmerUser = await User.findById(order.farmer);
    if (farmerUser) {
      await sendNotification({
        email: farmerUser.email,
        phone: farmerUser.phone,
        subject: 'Transaction Completed Successfully',
        message: `Buyer ${req.user.name} has confirmed receipt of crops. Payment has been dispatched to your verified ledger accounts.`,
      });
    }

    res.status(200).json({ success: true, message: 'Order completed successfully! You can now write a review.', order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get order details
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Auth validation
    if (
      order.buyer.toString() !== req.user._id.toString() &&
      order.farmer.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order details' });
    }

    // Try finding accompanying bill invoice
    const bill = await Bill.findOne({ order: order._id });

    res.status(200).json({ success: true, order, bill });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get order history (For Buyer or Farmer depending on logged-in role)
// @route   GET /api/orders
// @access  Private
export const getOrders = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'buyer') {
      query.buyer = req.user._id;
    } else if (req.user.role === 'farmer') {
      query.farmer = req.user._id;
    }

    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
