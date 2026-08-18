import express from 'express';
import {
  createOrder,
  approveOrder,
  payOrder,
  shipOrder,
  completeOrder,
  getOrderById,
  getOrders,
} from '../controllers/orderController.jsx';
import { protect, authorize } from '../middlewares/auth.jsx';

const router = express.Router();

router.use(protect);

router.post('/', authorize('buyer'), createOrder);
router.get('/', getOrders);
router.get('/:id', getOrderById);

router.put('/:id/approve', authorize('farmer'), approveOrder);
router.post('/:id/pay', authorize('buyer'), payOrder);
router.put('/:id/ship', authorize('farmer'), shipOrder);
router.put('/:id/complete', authorize('buyer'), completeOrder);

export default router;
