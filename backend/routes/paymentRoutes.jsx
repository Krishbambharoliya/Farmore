import express from 'express';
import { protect, authorize } from '../middlewares/auth.jsx';
import {
  createOrderWithPayment,
  getAdminPayments,
  approveOrder,
  getFarmerWallet,
  getFarmerOrdersWithInvoices,
  getInvoiceByOrder,
} from '../controllers/paymentController.jsx';

const router = express.Router();

// Buyer Routes
router.post('/orders/create-with-payment', protect, authorize('buyer', 'farmer', 'admin'), createOrderWithPayment);

// Admin Routes (/admin/payments)
router.get('/admin/payments', protect, authorize('admin'), getAdminPayments);
router.put('/admin/orders/:orderId/approve', protect, authorize('admin'), approveOrder);

// Farmer Routes (/farmer/wallet, /farmer/orders)
router.get('/farmer/wallet', protect, authorize('farmer', 'admin'), getFarmerWallet);
router.get('/farmer/orders', protect, authorize('farmer', 'admin'), getFarmerOrdersWithInvoices);

// Invoice Downloads
router.get('/invoices/order/:orderId', protect, getInvoiceByOrder);

export default router;
