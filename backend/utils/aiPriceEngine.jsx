// Simulated AI Crop Price Suggestion Engine

const BASE_MARKET_RATES = {
  cotton: 65,       // Rs. per kg
  wheat: 24,
  rice: 35,
  groundnut: 75,
  maize: 20,
  vegetables: 15,
  fruits: 45,
  others: 30,
};

/**
 * Calculates AI recommended selling price
 * @param {string} crop - Crop name/category
 * @param {number} quantity - Quantity of crops
 * @param {string} state - Location State
 * @param {string} district - Location District
 * @returns {object} Suggestions breakdown
 */
export const suggestCropPrice = (crop, quantity, state, district) => {
  const normalizedCrop = crop.toLowerCase().trim();
  
  // 1. Identify base price benchmark
  let basePrice = BASE_MARKET_RATES.others;
  for (const [key, value] of Object.entries(BASE_MARKET_RATES)) {
    if (normalizedCrop.includes(key)) {
      basePrice = value;
      break;
    }
  }

  // 2. Location logistics factor
  // Certain states are high production hubs, lower local rates but higher transport overheads
  let locationMultiplier = 1.0;
  const normalizedState = state.toLowerCase().trim();
  if (normalizedState.includes('punjab') || normalizedState.includes('haryana')) {
    locationMultiplier = 0.95; // High supply of grains
  } else if (normalizedState.includes('maharashtra') || normalizedState.includes('gujarat')) {
    locationMultiplier = 1.05; // Cotton and fruit commerce hubs
  } else if (normalizedState.includes('kerala') || normalizedState.includes('karnataka')) {
    locationMultiplier = 1.10; // High logistics cost for internal distribution
  }

  // 3. Bulk volume discount factor
  // High quantities suggest bulk wholesale trading, implying slightly lower pricing per unit
  let volumeFactor = 1.0;
  if (quantity >= 1000) {
    volumeFactor = 0.90; // 10% wholesale discount
  } else if (quantity >= 500) {
    volumeFactor = 0.95; // 5% discount
  }

  // 4. Seasonality fluctuations (Seasonal modifier)
  const currentMonth = new Date().getMonth(); // 0 to 11
  let seasonalFactor = 1.0;
  // Winter harvest (Rabi season: Wheat, Mustard)
  if (currentMonth >= 2 && currentMonth <= 4) {
    if (normalizedCrop.includes('wheat') || normalizedCrop.includes('grain')) {
      seasonalFactor = 0.92; // Post-harvest supply drop
    }
  }
  // Monsoon (Kharif: Rice, Cotton)
  if (currentMonth >= 9 && currentMonth <= 11) {
    if (normalizedCrop.includes('rice') || normalizedCrop.includes('cotton')) {
      seasonalFactor = 0.94;
    }
  }

  // Calculate final suggested price
  const suggestedPrice = Math.round(basePrice * locationMultiplier * volumeFactor * seasonalFactor);
  
  return {
    basePriceReference: basePrice,
    suggestedPrice: Math.max(1, suggestedPrice), // Prevent zero prices
    reasoning: `Based on current market rate of Rs. ${basePrice}/kg with state factors (${locationMultiplier}x), bulk volume factor (${volumeFactor}x), and seasonal availability (${seasonalFactor}x).`,
  };
};
