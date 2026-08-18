import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generateGeminiPriceSuggestion = async (cropDetails, weather) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is not configured in backend .env file.');
  }

  // Fallback/Ensure SDK instance is ready
  const aiInstance = ai || new GoogleGenAI({ apiKey });

  const prompt = `
You are an expert agricultural pricing AI model specialized in Indian agricultural markets.
Estimate a realistic and fair selling price range (in Indian Rupees INR) for the following crop listed by a farmer:

Crop details:
- Category: ${cropDetails.category}
- Crop Name: ${cropDetails.cropName}
- Listing Title: ${cropDetails.title || 'N/A'}
- Quantity: ${cropDetails.quantity} ${cropDetails.unit}
- Harvest Date: ${cropDetails.harvestDate}
- Description: ${cropDetails.description || 'N/A'}

Location:
- State: ${cropDetails.state}
- District: ${cropDetails.district}
- Village: ${cropDetails.village}

Current Local Weather in ${cropDetails.district}:
- Temperature: ${weather?.temp || 'N/A'}°C
- Humidity: ${weather?.humidity || 'N/A'}%
- Rain/Precipitation: ${weather?.rain || 'N/A'}%
- Wind Speed: ${weather?.wind || 'N/A'} km/h
- Conditions: ${weather?.condition || 'N/A'}

Consider the crop details, volume/quantity, harvest date, location, current weather, seasonal demand, and general Indian market conditions.
Return ONLY valid JSON matching the following structure exactly. Do not wrap the JSON in markdown formatting (like \`\`\`json ... \`\`\`), backticks, or any other wrapper. Return raw JSON text.

{
  "priceRange": "₹[low] - ₹[high] per [unit]",
  "confidence": "[percentage, e.g. 90%]",
  "marketDemand": "[short demand description, e.g. High demand / Moderate demand]",
  "weatherImpact": "[how current weather affects sales or crop storage/shipping]",
  "bestSellingTime": "[e.g. Sell within the next 2 days / Sell immediately / Store for 1 week]",
  "recommendation": "[actionable advice for the farmer]",
  "priceReason": "[brief explanation of why this price range was suggested]",
  "farmerTip": "[specific tips for getting the best value, e.g. compare nearby markets, negotiate transport]",
  "summary": "[a one-sentence summary of the price range and recommendation]"
}
`;

  try {
    const response = await aiInstance.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error('Gemini API did not return any content.');
    }

    let cleanedText = rawText.trim();
    if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/```$/, '').trim();
    }

    const resultJson = JSON.parse(cleanedText);
    return resultJson;
  } catch (error) {
    console.error('Failed to generate or parse Gemini suggestion:', error);
    throw new Error(error.message || 'Gemini AI did not return a valid JSON structure matching the required schema.');
  }
};

