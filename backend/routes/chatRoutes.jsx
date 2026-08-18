import express from 'express';
import { sendMessage, getChatLogs } from '../controllers/chatController.jsx';
import { protect } from '../middlewares/auth.jsx';
import upload from '../middlewares/upload.jsx';

const router = express.Router();

router.use(protect);

router.post('/', upload.single('attachment'), sendMessage);
router.get('/:orderId', getChatLogs);

export default router;
