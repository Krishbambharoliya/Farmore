import express from 'express';
import { getMarketPrices, getWeatherData, getAutocompleteSuggestions } from '../controllers/systemController.jsx';

const router = express.Router();

router.get('/market-prices', getMarketPrices);
router.get('/weather/search/autocomplete', getAutocompleteSuggestions);
router.get('/weather/:district', getWeatherData);

export default router;
