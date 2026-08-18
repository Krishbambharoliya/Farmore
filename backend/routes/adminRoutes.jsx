import express from 'express';
import {
  getAdminStats,
  verifyUser,
  verifyProduct,
  verifyOrder,
  getPendingUsers,
  getPendingOrders,
  getAllBills,
} from '../controllers/adminController.jsx';
import { protect, authorize } from '../middlewares/auth.jsx';

const router = express.Router();

router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getAdminStats);
router.get('/users/pending', getPendingUsers);
router.put('/users/:id/verify', verifyUser);
router.put('/products/:id/verify', verifyProduct);
router.get('/orders/pending', getPendingOrders);
router.put('/orders/:id/verify', verifyOrder);
router.get('/bills', getAllBills);

export default router;
