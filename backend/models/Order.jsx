import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    buyerName: {
      type: String,
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmerName: {
      type: String,
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productTitle: {
      type: String,
      required: true,
    },
    quantityOrdered: {
      type: Number,
      required: [true, 'Please specify order quantity'],
      min: [1, 'Quantity must be at least 1'],
    },
    // Price breakdown fields
    subtotal: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    totalPrice: { type: Number, required: true }, // kept for backward compat

    // Payment fields
    paymentMethod: {
      type: String,
      enum: ['COD', 'GPAY', 'PHONEPE', 'online'],
      default: 'COD',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'PENDING_COD', 'PAID'],
      default: 'PENDING_COD',
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'approved', 'paid', 'in_transit', 'delivered', 'completed', 'cancelled', 'PENDING_ADMIN_APPROVAL', 'APPROVED', 'DELIVERED', 'CANCELLED'],
      default: 'PENDING_ADMIN_APPROVAL',
    },
    deliveryAddress: {
      state: { type: String, required: true },
      district: { type: String, required: true },
      village: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    trackingNumber: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Order', OrderSchema);
