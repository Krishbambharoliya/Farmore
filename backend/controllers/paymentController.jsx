import mongoose from 'mongoose';
import Order from '../models/Order.jsx';
import Product from '../models/Product.jsx';
import Payment from '../models/Payment.jsx';
import Wallet from '../models/Wallet.jsx';
import WalletTransaction from '../models/WalletTransaction.jsx';
import Invoice from '../models/Invoice.jsx';
import { generateInvoicePDF } from '../utils/invoiceGenerator.jsx';

// 1. Create Order with Payment Method Selection (Buyer Flow)
export const createOrderWithPayment = async (req, res) => {
  try {
    const { productId, quantity, deliveryAddress, paymentMethod } = req.body;
    const buyerId = req.user._id;
    const buyerName = req.user.name;

    if (!productId || !quantity || !deliveryAddress || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'All order fields and payment method are required.' });
    }

    if (!['COD', 'GPAY', 'PHONEPE'].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method selected.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (product.quantity < quantity) {
      return res.status(400).json({ success: false, message: `Only ${product.quantity} units available.` });
    }

    const subtotal = Math.round(product.price * quantity);
    const gstAmount = Math.round(subtotal * 0.05); // 5% GST
    const grandTotal = subtotal + gstAmount;

    let paymentStatus = paymentMethod === 'COD' ? 'PENDING_COD' : 'PAID';
    const orderStatus = 'PENDING_ADMIN_APPROVAL';

    // Create Order
    const newOrder = new Order({
      buyer: buyerId,
      buyerName,
      farmer: product.farmer,
      farmerName: product.farmerName || 'Farmer',
      product: product._id,
      productTitle: product.title,
      quantityOrdered: quantity,
      totalPrice: grandTotal,
      subtotal,
      gstAmount,
      grandTotal,
      paymentMethod,
      paymentStatus,
      orderStatus,
      deliveryAddress,
    });

    await newOrder.save();

    // Deduct stock quantity safely
    const updatedQty = product.quantity - quantity;
    const updatePayload = { quantity: Math.max(0, updatedQty) };
    if (updatedQty <= 0) {
      updatePayload.status = 'sold_out';
    }
    await Product.findByIdAndUpdate(product._id, updatePayload);

    // Generate UPI Deep Link if GPay or PhonePe
    let upiDeepLink = null;
    if (paymentMethod === 'GPAY' || paymentMethod === 'PHONEPE') {
      const merchantUpi = process.env.MERCHANT_UPI_ID || 'farmora@upi';
      const merchantName = encodeURIComponent('Farmora Marketplace');
      const orderNote = encodeURIComponent(`Order_${newOrder._id}`);
      upiDeepLink = `upi://pay?pa=${merchantUpi}&pn=${merchantName}&am=${grandTotal}&cu=INR&tn=${orderNote}`;
    }

    // Create Payment Record
    const newPayment = new Payment({
      order: newOrder._id,
      buyer: buyerId,
      amount: grandTotal,
      method: paymentMethod,
      transactionId: paymentMethod === 'COD' ? `COD-${Date.now()}` : `UPI-${Date.now()}`,
      status: paymentStatus,
      paidAt: paymentStatus === 'PAID' ? new Date() : null,
    });

    await newPayment.save();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully and submitted for Admin approval.',
      order: newOrder,
      upiDeepLink,
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ success: false, message: 'Server error while processing order.' });
  }
};

// 2. Admin Panel — Get All Payments & Summary (Admin Role Required)
export const getAdminPayments = async (req, res) => {
  try {
    const { method, status } = req.query;
    let query = {};

    if (method && method !== 'ALL') {
      query.paymentMethod = method;
    }

    if (status && status !== 'ALL') {
      if (status === 'PENDING') {
        query.orderStatus = 'PENDING_ADMIN_APPROVAL';
      } else if (status === 'PAID') {
        query.paymentStatus = 'PAID';
      } else if (status === 'DELIVERED' || status === 'APPROVED') {
        query.orderStatus = { $in: ['APPROVED', 'DELIVERED'] };
      }
    }

    const orders = await Order.find(query)
      .populate('buyer', 'name email phone')
      .populate('farmer', 'name email phone')
      .sort({ createdAt: -1 });

    // Calculate Summary Metrics
    const allOrders = await Order.find({});
    let totalCollectedAmount = 0;
    let pendingCodAmount = 0;
    let pendingApprovalsCount = 0;

    allOrders.forEach((ord) => {
      if (ord.paymentStatus === 'PAID') {
        totalCollectedAmount += ord.grandTotal || ord.totalPrice || 0;
      }
      if (ord.paymentMethod === 'COD' && ord.orderStatus === 'PENDING_ADMIN_APPROVAL') {
        pendingCodAmount += ord.grandTotal || ord.totalPrice || 0;
      }
      if (ord.orderStatus === 'PENDING_ADMIN_APPROVAL') {
        pendingApprovalsCount += 1;
      }
    });

    res.json({
      success: true,
      summary: {
        totalCollectedAmount,
        pendingCodAmount,
        pendingApprovalsCount,
      },
      orders,
    });
  } catch (error) {
    console.error('Error fetching admin payments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment records.' });
  }
};

// 3. Admin Approval & Mark Delivered -> Triggers Wallet Credit + Invoice Generation
export const approveOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.orderStatus === 'DELIVERED' || order.orderStatus === 'APPROVED') {
      return res.status(400).json({ success: false, message: 'Order is already approved/delivered.' });
    }

    // Mark Order as DELIVERED & PAID
    order.orderStatus = 'DELIVERED';
    order.paymentStatus = 'PAID';
    await Order.findByIdAndUpdate(order._id, { orderStatus: 'DELIVERED', paymentStatus: 'PAID' });

    // Update matching payment record
    await Payment.findOneAndUpdate(
      { order: order._id },
      { status: 'PAID', paidAt: new Date() },
      { upsert: true }
    );

    // Calculate Platform Commission
    const commissionPercent = parseFloat(process.env.PLATFORM_COMMISSION_PERCENT || '5');
    const grandTotal = order.grandTotal || order.totalPrice || 0;
    const commissionAmount = Math.round(grandTotal * (commissionPercent / 100));
    const farmerCreditAmount = grandTotal - commissionAmount;

    // Credit Farmer Wallet
    let wallet = await Wallet.findOne({ farmer: order.farmer });
    if (!wallet) {
      wallet = new Wallet({ farmer: order.farmer, balance: 0 });
    }
    wallet.balance += farmerCreditAmount;
    await wallet.save();

    // Insert Wallet Transaction (Type: CREDIT)
    const walletTx = new WalletTransaction({
      farmer: order.farmer,
      order: order._id,
      amount: farmerCreditAmount,
      type: 'CREDIT',
      description: `Payment credit for Order #${order._id} (less ${commissionPercent}% platform commission)`,
    });
    await walletTx.save();

    // Auto-Generate Invoice PDF
    let invoiceRecord = null;
    try {
      const pdfData = await generateInvoicePDF(order);
      invoiceRecord = await Invoice.create({
        order: order._id,
        farmer: order.farmer,
        buyer: order.buyer,
        invoiceNumber: pdfData.invoiceNumber,
        fileUrl: pdfData.fileUrl,
        subTotal: pdfData.subTotal,
        gstAmount: pdfData.gstAmount,
        grandTotal: pdfData.grandTotal,
        paymentMethod: order.paymentMethod || 'COD',
      });
    } catch (pdfErr) {
      console.error('Invoice PDF Generation error:', pdfErr);
    }

    res.json({
      success: true,
      message: 'Order approved & marked Delivered! Farmer wallet credited and invoice generated.',
      order,
      farmerCreditAmount,
      invoice: invoiceRecord,
    });
  } catch (error) {
    console.error('Error approving order:', error);
    res.status(500).json({ success: false, message: 'Server error during order approval.' });
  }
};

// 4. Farmer Wallet View (Role: Farmer)
export const getFarmerWallet = async (req, res) => {
  try {
    const farmerId = req.user._id;

    let wallet = await Wallet.findOne({ farmer: farmerId });
    if (!wallet) {
      wallet = await Wallet.create({ farmer: farmerId, balance: 0 });
    }

    const transactions = await WalletTransaction.find({ farmer: farmerId })
      .populate('order', 'productTitle grandTotal totalPrice paymentMethod createdAt')
      .sort({ createdAt: -1 });

    // Attach matching invoice details
    const orderIds = transactions.map((t) => t.order?._id).filter(Boolean);
    const invoices = await Invoice.find({ order: { $in: orderIds } });
    const invoiceMap = {};
    invoices.forEach((inv) => {
      invoiceMap[inv.order.toString()] = inv;
    });

    const enrichedTransactions = transactions.map((tx) => {
      const txObj = tx.toObject();
      if (tx.order && invoiceMap[tx.order._id.toString()]) {
        txObj.invoice = invoiceMap[tx.order._id.toString()];
      }
      return txObj;
    });

    res.json({
      success: true,
      balance: wallet.balance,
      transactions: enrichedTransactions,
    });
  } catch (error) {
    console.error('Error fetching farmer wallet:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch wallet information.' });
  }
};

// 5. Farmer Orders List with Invoices
export const getFarmerOrdersWithInvoices = async (req, res) => {
  try {
    const farmerId = req.user._id;

    const orders = await Order.find({ farmer: farmerId })
      .populate('buyer', 'name email phone')
      .sort({ createdAt: -1 });

    const orderIds = orders.map((o) => o._id);
    const invoices = await Invoice.find({ order: { $in: orderIds } });
    const invoiceMap = {};
    invoices.forEach((inv) => {
      invoiceMap[inv.order.toString()] = inv;
    });

    const enrichedOrders = orders.map((ord) => {
      const ordObj = ord.toObject();
      if (invoiceMap[ord._id.toString()]) {
        ordObj.invoice = invoiceMap[ord._id.toString()];
      }
      return ordObj;
    });

    res.json({
      success: true,
      orders: enrichedOrders,
    });
  } catch (error) {
    console.error('Error fetching farmer orders:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch farmer orders.' });
  }
};

// 6. Download Invoice PDF by Order ID / Invoice ID
export const getInvoiceByOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const invoice = await Invoice.findOne({ order: orderId });

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found for this order.' });
    }

    res.json({
      success: true,
      invoice,
    });
  } catch (error) {
    console.error('Error fetching invoice:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve invoice.' });
  }
};
