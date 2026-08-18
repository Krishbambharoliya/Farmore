import mongoose from 'mongoose';

const MarketPriceItemSchema = new mongoose.Schema({
  crop: { type: String, required: true },
  pricePerUnit: { type: Number, required: true },
  unit: { type: String, default: 'kg' },
});

const WeatherInfoSchema = new mongoose.Schema({
  district: { type: String, required: true },
  temp: { type: Number, default: 30 },
  humidity: { type: Number, default: 60 },
  rain: { type: Number, default: 10 },
  wind: { type: Number, default: 15 },
  sunrise: { type: String, default: '05:45 AM' },
  sunset: { type: String, default: '06:50 PM' },
  forecast: [
    {
      day: String,
      temp: Number,
      condition: String,
    }
  ],
  tips: [String],
});

const SystemDataSchema = new mongoose.Schema(
  {
    marketPrices: [MarketPriceItemSchema],
    weatherCache: [WeatherInfoSchema],
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('SystemData', SystemDataSchema);
