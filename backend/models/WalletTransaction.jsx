import mongoose from 'mongoose';

const WalletTransactionSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('WalletTransaction', WalletTransactionSchema);
