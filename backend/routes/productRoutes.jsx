import express from 'express';
import {
  createProduct,
  getProducts,
  getProductById,
  getMyProducts,
  updateProduct,
  deleteProduct,
  getPriceSuggestion,
  getGeminiPriceSuggestion,
  addProductReview,
} from '../controllers/productController.jsx';
import { protect, authorize } from '../middlewares/auth.jsx';
import upload from '../middlewares/upload.jsx';

const router = express.Router();

// Public routes
router.get('/', getProducts);
router.get('/details/:id', getProductById);

// Farmer only actions
router.post(
  '/',
  protect,
  authorize('farmer'),
  upload.array('images', 5),
  createProduct
);
router.post(
  '/suggest-price',
  protect,
  authorize('farmer'),
  getPriceSuggestion
);
router.post(
  '/suggest-gemini-price',
  protect,
  authorize('farmer'),
  getGeminiPriceSuggestion
);
router.get(
  '/farmer/my',
  protect,
  authorize('farmer'),
  getMyProducts
);

// Farmer/Admin edit & delete
router.put('/:id', protect, updateProduct);
router.delete('/:id', protect, deleteProduct);

// Buyer only actions
router.post(
  '/:id/review',
  protect,
  authorize('buyer'),
  addProductReview
);

export default router;
