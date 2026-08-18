import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Configuration imports
import connectDB from './config/db.jsx';
import { seedDatabase } from './utils/seeder.jsx';

// Route imports
import authRoutes from './routes/authRoutes.jsx';
import productRoutes from './routes/productRoutes.jsx';
import orderRoutes from './routes/orderRoutes.jsx';
import adminRoutes from './routes/adminRoutes.jsx';
import chatRoutes from './routes/chatRoutes.jsx';
import systemRoutes from './routes/systemRoutes.jsx';
import paymentRoutes from './routes/paymentRoutes.jsx';

// Initialize env
dotenv.config();

// Connect to MongoDB
connectDB().then(() => {
  seedDatabase();
});

const app = express();

// Security middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Enable CORS for development
app.use(cors({
  origin: '*', // In production, replace with specific frontend URI
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Express request JSON body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting configuration
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
  }
});
app.use('/api/', limiter);

// Resolve static uploads directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Serve static uploaded files (crop images, bill PDFs, etc)
app.use('/uploads', express.static(uploadDir));

// API Mount points
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/payments', paymentRoutes);

// Fallback test route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Farmora AI-Powered Smart Agriculture Marketplace API is active.'
  });
});

// Global 404 Route handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found - ${req.originalUrl}`
  });
});

// Global Centralized Error handler middleware
app.use((err, req, res, next) => {
  console.error('ERROR LOG:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

export default app;
