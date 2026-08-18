import Product from '../models/Product.jsx';
import { suggestCropPrice } from '../utils/aiPriceEngine.jsx';
import SystemData from '../models/SystemData.jsx';
import { generateGeminiPriceSuggestion } from '../utils/geminiService.jsx';

// @desc    Suggest Crop price based on AI rules
// @route   POST /api/products/suggest-price
// @access  Private (Farmer)
export const getPriceSuggestion = async (req, res) => {
  try {
    const { crop, quantity, state, district } = req.body;

    if (!crop || !quantity || !state || !district) {
      return res.status(400).json({
        success: false,
        message: 'Please provide crop category/title, quantity, state, and district',
      });
    }

    const priceDetails = suggestCropPrice(crop, quantity, state, district);

    res.status(200).json({
      success: true,
      data: priceDetails,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new Crop listing
// @route   POST /api/products
// @access  Private (Farmer)
export const createProduct = async (req, res) => {
  try {
    const { cropName, title, description, category, price, quantity, unit, harvestDate, state, district, village, aiPriceSuggested } = req.body;

    // Handle uploaded file paths from Multer middleware
    let filePaths = [];
    if (req.files && req.files.length > 0) {
      filePaths = req.files.map((file) => `/uploads/${file.filename}`);
    } else {
      // Add a fallback dummy placeholder image so we don't crash
      filePaths = ['/uploads/placeholder.png'];
    }

    // Determine today's standard rate
    const aiDetails = suggestCropPrice(category, quantity, state || req.user.address.state, district || req.user.address.district);

    const product = await Product.create({
      farmer: req.user._id,
      farmerName: req.user.name,
      cropName,
      title,
      description,
      category,
      price: Number(price),
      aiPriceSuggested: Number(aiPriceSuggested) || aiDetails.suggestPrice,
      marketPriceReference: aiDetails.basePriceReference,
      quantity: Number(quantity),
      unit: unit || 'kg',
      harvestDate,
      images: filePaths,
      location: {
        state: state || req.user.address.state,
        district: district || req.user.address.district,
        village: village || req.user.address.village,
      },
      status: 'pending', // Awaiting Admin Approval
    });

    res.status(201).json({
      success: true,
      message: 'Product listing submitted successfully. Awaiting admin approval.',
      product,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all products (with location filters, category filters, and search query)
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res) => {
  try {
    const { state, district, category, search, status } = req.query;

    let query = {};

    // Standard filter is approved crops for buyers, but admins/farmers can query differently
    if (status) {
      query.status = status;
    } else {
      query.status = 'approved';
    }

    if (state) {
      query['location.state'] = { $regex: state, $options: 'i' };
    }
    if (district) {
      query['location.district'] = { $regex: district, $options: 'i' };
    }
    if (category) {
      query.category = category;
    }
    if (search) {
      query.$or = [
        { cropName: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const products = await Product.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single product details
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }
    res.status(200).json({ success: true, product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get products published by the logged-in Farmer
// @route   GET /api/products/farmer/my
// @access  Private (Farmer)
export const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({ farmer: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a crop listing
// @route   PUT /api/products/:id
// @access  Private (Farmer)
export const updateProduct = async (req, res) => {
  try {
    let product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    // Verify ownership
    if (product.farmer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this listing' });
    }

    // Update fields
    const updatedData = { ...req.body };

    // Reset status to pending for review if edited (optional safety)
    if (req.user.role !== 'admin') {
      updatedData.status = 'pending';
    }

    product = await Product.findByIdAndUpdate(req.params.id, updatedData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, message: 'Listing updated successfully', product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a crop listing
// @route   DELETE /api/products/:id
// @access  Private (Farmer/Admin)
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    // Verify ownership
    if (product.farmer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this listing' });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Crop listing deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Submit a rating and comment review for a crop
// @route   POST /api/products/:id/review
// @access  Private (Buyer)
export const addProductReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    // Add review
    const review = {
      buyer: req.user._id,
      buyerName: req.user.name,
      rating: Number(rating),
      comment,
    };

    product.reviews.push(review);
    await product.save();

    res.status(201).json({ success: true, message: 'Review added successfully', product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const fetchWeatherForDistrict = async (district) => {
  try {
    const normalizedDistrict = district.trim().toLowerCase();
    let sysData = await SystemData.findOne();
    if (!sysData) {
      sysData = await SystemData.create({ weatherCache: [] });
    }
    let weather = sysData.weatherCache.find(
      (w) => w.district.toLowerCase() === normalizedDistrict
    );
    if (weather) return weather;

    let lat, lon;
    try {
      const geoResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(district)}&limit=1`,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          }
        }
      );
      if (geoResponse.ok) {
        const geoData = await geoResponse.json();
        if (geoData && geoData.length > 0) {
          lat = geoData[0].lat;
          lon = geoData[0].lon;
        }
      }
    } catch (err) {
      console.error('Nominatim geocoding error:', err);
    }

    if (lat && lon) {
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&timezone=auto`;
      const weatherRes = await fetch(weatherUrl);
      if (weatherRes.ok) {
        const wData = await weatherRes.json();

        const mapWeatherCode = (code) => {
          if (code === 0) return 'Clear sky';
          if (code >= 1 && code <= 3) return 'Mainly clear / Partly cloudy';
          if (code >= 45 && code <= 48) return 'Foggy';
          if (code >= 51 && code <= 55) return 'Drizzle';
          if (code >= 61 && code <= 65) return 'Rainy';
          if (code >= 71 && code <= 77) return 'Snowy';
          if (code >= 80 && code <= 82) return 'Showers';
          if (code >= 95 && code <= 99) return 'Thunderstorm';
          return 'Pleasant';
        };

        const conditionText = mapWeatherCode(wData.current.weather_code);
        const freshWeather = {
          district: district,
          temp: Math.round(wData.current.temperature_2m),
          humidity: wData.current.relative_humidity_2m || 60,
          rain: Math.round(wData.current.rain || wData.current.precipitation || 0),
          wind: Math.round(wData.current.wind_speed_10m || 10),
          condition: conditionText,
          tips: ['Favorable conditions for agricultural operations.']
        };

        sysData.weatherCache.push(freshWeather);
        await sysData.save();
        return freshWeather;
      }
    }

    return {
      district: district,
      temp: 28,
      humidity: 60,
      rain: 10,
      wind: 12,
      condition: 'Pleasant',
      tips: ['Favorable weather conditions.']
    };
  } catch (err) {
    console.error('Weather resolver failed:', err);
    return {
      district: district,
      temp: 28,
      humidity: 60,
      rain: 10,
      wind: 12,
      condition: 'Pleasant',
      tips: ['Favorable weather conditions.']
    };
  }
};

// @desc    Suggest Crop price based on Gemini AI analysis
// @route   POST /api/products/suggest-gemini-price
// @access  Private (Farmer)
export const getGeminiPriceSuggestion = async (req, res) => {
  try {
    const {
      category,
      cropName,
      title,
      quantity,
      unit,
      harvestDate,
      state,
      district,
      village,
      description,
    } = req.body;

    if (!category || !cropName || !quantity || !unit || !harvestDate || !state || !district || !village) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: Category, Crop Name, Quantity, Unit, Harvest Date, State, District, and Village.',
      });
    }

    const weather = await fetchWeatherForDistrict(district);

    const resultJson = await generateGeminiPriceSuggestion(
      {
        category,
        cropName,
        title,
        quantity,
        unit,
        harvestDate,
        state,
        district,
        village,
        description,
      },
      weather
    );

    res.status(200).json({
      success: true,
      data: resultJson,
    });
  } catch (error) {
    console.error('Gemini Suggestion error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate Gemini AI suggestion.',
    });
  }
};
