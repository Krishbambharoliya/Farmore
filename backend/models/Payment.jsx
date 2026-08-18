import mongoose from 'mongoose';

const PaymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ['COD', 'GPAY', 'PHONEPE', 'online'], default: 'COD' },
    transactionId: { type: String, default: '' },
    status: { type: String, enum: ['PENDING_COD', 'PAID', 'FAILED', 'REFUNDED'], default: 'PENDING_COD' },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', PaymentSchema);
