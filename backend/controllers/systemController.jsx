import SystemData from '../models/SystemData.jsx';

const MOCK_WEATHER_ADVICE = {
  highTemp: [
    'Monitor soil moisture frequently; heat increases evapotranspiration.',
    'Apply mulch to retain dampness around vegetable roots.',
    'Water crops early in the morning or late in the evening to reduce water loss.',
  ],
  rainy: [
    'Ensure proper drainage channels are clear to prevent waterlogging.',
    'Delay pesticide/fertilizer spray applications to avoid runoff washouts.',
    'Check crop leaves for fungal infections induced by damp environments.',
  ],
  pleasant: [
    'Ideal climate for fertilizer applications.',
    'Conduct pruning and crop inspection workflows.',
    'Favorable weather for harvesting grains and oilseeds.',
  ],
};

const DEFAULT_MARKET_PRICES = [
  { crop: 'Cotton', pricePerUnit: 68, unit: 'kg' },
  { crop: 'Wheat', pricePerUnit: 25, unit: 'kg' },
  { crop: 'Rice', pricePerUnit: 34, unit: 'kg' },
  { crop: 'Groundnut', pricePerUnit: 78, unit: 'kg' },
  { crop: 'Maize', pricePerUnit: 21, unit: 'kg' },
  { crop: 'Vegetables', pricePerUnit: 18, unit: 'kg' },
  { crop: 'Fruits', pricePerUnit: 48, unit: 'kg' },
];

// @desc    Get live commodity prices
// @route   GET /api/system/market-prices
// @access  Public
export const getMarketPrices = async (req, res) => {
  try {
    let sysData = await SystemData.findOne();
    if (!sysData) {
      sysData = await SystemData.create({
        marketPrices: DEFAULT_MARKET_PRICES,
        weatherCache: [],
      });
    }

    res.status(200).json({
      success: true,
      lastUpdated: sysData.lastUpdated,
      prices: sysData.marketPrices,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const VALID_DISTRICTS = [
  'nagpur', 'pune', 'mumbai', 'delhi', 'thane', 'nashik', 'aurangabad', 'amravati',
  'wardha', 'bhandara', 'gondia', 'chandrapur', 'yavatmal', 'gadchiroli', 'kolhapur',
  'solapur', 'jalgaon', 'nanded', 'satara', 'sangli', 'latur', 'buldhana', 'akola',
  'dhule', 'osmanabad', 'beed', 'jalna', 'hingoli', 'raigad', 'ratnagiri', 'sindhudurg',
  'bengaluru', 'bangalore', 'chennai', 'kolkata', 'hyderabad', 'ahmedabad', 'surat',
  'jaipur', 'lucknow', 'kanpur', 'patna', 'bhopal', 'indore', 'coimbatore', 'madurai',
  'visakhapatnam', 'vijayawada', 'kochi', 'trivandrum', 'ludhiana', 'amritsar', 'jalandhar',
  'shimla', 'dehradun', 'haridwar', 'ranchi', 'jamshedpur', 'raipur', 'bilaspur', 'patiala',
  'guwahati', 'shillong', 'imphal', 'aizawl', 'kohima', 'gangtok', 'itanagar', 'panaji',
  'margarao', 'pondicherry', 'port blair', 'kavaratti', 'chandigarh', 'general'
];

// Helper to map WMO weather interpretation codes to conditions
const mapWeatherCode = (code) => {
  if (code === 0) return 'Sunny / Clear';
  if ([1, 2, 3].includes(code)) return 'Partly Cloudy';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Light Drizzle';
  if ([61, 63, 65, 66, 67].includes(code)) return 'Rainy';
  if ([80, 81, 82].includes(code)) return 'Showers';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snowy';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Pleasant';
};

// Helper to format ISO time (e.g. "2026-07-19T06:05" to "06:05 AM")
const formatTime = (timeStr) => {
  if (!timeStr) return '06:00 AM';
  const parts = timeStr.split('T');
  if (parts.length < 2) return '06:00 AM';
  const timePart = parts[1]; // "HH:MM"
  const timeSplit = timePart.split(':');
  let hours = parseInt(timeSplit[0], 10);
  const minutes = timeSplit[1];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
};

// @desc    Get autocomplete suggestions for locations
// @route   GET /api/system/weather/search/autocomplete
// @access  Public
export const getAutocompleteSuggestions = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) {
      return res.status(200).json({ success: true, results: [] });
    }

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Nominatim API responded with status ${response.status}`);
    }

    const data = await response.json();

    const results = data.map((item) => ({
      display_name: item.display_name,
      lat: item.lat,
      lon: item.lon,
    }));

    return res.status(200).json({ success: true, results });
  } catch (error) {
    console.error('Autocomplete suggestions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve suggestions.' });
  }
};

// @desc    Get localized weather alerts and farming hints
// @route   GET /api/system/weather/:district
// @access  Public
export const getWeatherData = async (req, res) => {
  try {
    const district = req.params.district || 'General';
    const normalizedDistrict = district.trim().toLowerCase();

    let lat = req.query.lat;
    let lon = req.query.lon;

    // Check system cache or create a profile for this location
    let sysData = await SystemData.findOne();
    if (!sysData) {
      sysData = await SystemData.create({
        marketPrices: DEFAULT_MARKET_PRICES,
        weatherCache: [],
      });
    }

    let weather = sysData.weatherCache.find(
      (w) => w.district.toLowerCase() === normalizedDistrict
    );

    // If not found in cache, or if we have new coordinates, fetch fresh weather
    if (!weather || lat || lon) {
      // 1. Resolve coordinates if not provided (with smart fallback)
      if (!lat || !lon) {
        try {
          const searchTerms = [district];
          if (district.includes(',')) {
            const parts = district.split(',').map(s => s.trim()).filter(Boolean);
            while (parts.length > 1) {
              parts.shift();
              searchTerms.push(parts.join(', '));
            }
          }

          for (const term of searchTerms) {
            const geoResponse = await fetch(

              `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(term)}&limit=1`,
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
                break;
              }
            }
          }
        } catch (geoErr) {
          console.error('Geocoding API error:', geoErr);
        }
      }

      // 2. Fetch live weather from Open-Meteo if coordinates are available
      if (lat && lon) {
        try {
          const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`;
          const weatherRes = await fetch(weatherUrl);

          if (weatherRes.ok) {
            const wData = await weatherRes.json();

            const currentTemp = Math.round(wData.current.temperature_2m);
            const humidity = wData.current.relative_humidity_2m;
            const wind = Math.round(wData.current.wind_speed_10m);
            const condition = mapWeatherCode(wData.current.weather_code);
            const sunrise = formatTime(wData.daily.sunrise[0]);
            const sunset = formatTime(wData.daily.sunset[0]);

            const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const forecast = wData.daily.time.map((timeStr, idx) => {
              const date = new Date(timeStr);
              const dayName = daysOfWeek[date.getDay()];
              const maxTemp = Math.round(wData.daily.temperature_2m_max[idx]);
              return {
                day: dayName,
                temp: maxTemp,
                condition: mapWeatherCode(wData.daily.weather_code[idx])
              };
            });

            // Map custom farming tips based on weather conditions
            let tips = MOCK_WEATHER_ADVICE.pleasant;
            const condLower = condition.toLowerCase();
            if (condLower.includes('rain') || condLower.includes('drizzle') || condLower.includes('shower') || condLower.includes('thunderstorm')) {
              tips = MOCK_WEATHER_ADVICE.rainy;
            } else if (currentTemp >= 32) {
              tips = MOCK_WEATHER_ADVICE.highTemp;
            }

            const freshWeather = {
              district: district,
              temp: currentTemp,
              humidity: humidity || 60,
              rain: Math.round(wData.current.rain || wData.current.precipitation || 0),
              wind,
              sunrise,
              sunset,
              forecast,
              tips
            };

            // Update cache in database
            const cacheIdx = sysData.weatherCache.findIndex(
              (w) => w.district.toLowerCase() === normalizedDistrict
            );
            if (cacheIdx > -1) {
              sysData.weatherCache[cacheIdx] = freshWeather;
            } else {
              sysData.weatherCache.push(freshWeather);
            }
            await sysData.save();

            weather = freshWeather;
          }
        } catch (wErr) {
          console.error('Open-Meteo Weather API error:', wErr);
        }
      }
    }

    // 3. Fallback to mock simulation ONLY if the live APIs failed / were offline,
    // and the requested name is in VALID_DISTRICTS list.
    if (!weather) {
      if (!VALID_DISTRICTS.includes(normalizedDistrict)) {
        return res.status(404).json({
          success: false,
          message: `District "${district}" was not found. Please try searching for a valid district name (e.g. Nagpur, Pune, Mumbai, Delhi, etc.)`
        });
      }

      const seed = normalizedDistrict.length;
      const isRainy = seed % 3 === 0;
      const isHot = seed % 2 === 0;

      let condition = 'Pleasant';
      let temp = 27;
      let rain = 5;
      let tips = MOCK_WEATHER_ADVICE.pleasant;

      if (isRainy) {
        condition = 'Light Showers';
        temp = 24;
        rain = 75;
        tips = MOCK_WEATHER_ADVICE.rainy;
      } else if (isHot) {
        condition = 'Sunny / Warm';
        temp = 36;
        rain = 0;
        tips = MOCK_WEATHER_ADVICE.highTemp;
      }

      weather = {
        district: district,
        temp,
        humidity: isRainy ? 85 : 55,
        rain,
        wind: 12 + (seed % 10),
        sunrise: '05:38 AM',
        sunset: '06:48 PM',
        forecast: [
          { day: 'Mon', temp: temp, condition },
          { day: 'Tue', temp: temp + 1, condition: isRainy ? 'Cloudy' : 'Sunny' },
          { day: 'Wed', temp: temp - 1, condition },
          { day: 'Thu', temp: temp, condition: 'Sunny' },
          { day: 'Fri', temp: temp + 2, condition: 'Sunny' },
          { day: 'Sat', temp: temp, condition: 'Cloudy' },
          { day: 'Sun', temp: temp - 1, condition },
        ],
        tips,
      };

      sysData.weatherCache.push(weather);
      await sysData.save();
    }

    res.status(200).json({
      success: true,
      weather,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
