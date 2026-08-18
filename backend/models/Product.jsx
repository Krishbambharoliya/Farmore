import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema(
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
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const ProductSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmerName: {
      type: String,
      required: true,
    },
    cropName: {
      type: String,
      required: [true, 'Please add the crop name'],
      trim: true,
    },
    title: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please add a product description'],
    },
    category: {
      type: String,
      required: [true, 'Please specify crop category'],
      enum: ['grains', 'vegetables', 'fruits', 'pulses', 'fibers', 'oilseeds', 'others'],
    },
    price: {
      type: Number,
      required: [true, 'Please add a price per unit'],
      min: [1, 'Price must be greater than 0'],
    },
    aiPriceSuggested: {
      type: Number,
    },
    marketPriceReference: {
      type: Number,
    },
    quantity: {
      type: Number,
      required: [true, 'Please specify quantity'],
      min: [1, 'Quantity must be at least 1'],
    },
    unit: {
      type: String,
      default: 'kg',
      enum: ['kg', 'quintal', 'ton', 'dozen', 'others'],
    },
    images: {
      type: [String],
      required: [true, 'Please upload at least one image of the crop'],
    },
    video: {
      type: String,
      default: '',
    },
    harvestDate: {
      type: Date,
      required: [true, 'Please specify the harvest date'],
    },
    location: {
      state: { type: String, required: true },
      district: { type: String, required: true },
      village: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviews: [ReviewSchema],
    averageRating: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

ProductSchema.pre('save', function (next) {
  if (this.reviews && this.reviews.length > 0) {
    const sum = this.reviews.reduce((acc, r) => acc + r.rating, 0);
    this.averageRating = parseFloat((sum / this.reviews.length).toFixed(1));
  } else {
    this.averageRating = 0;
  }
  next();
});

export default mongoose.model('Product', ProductSchema);
