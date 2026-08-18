import React, { useState, useEffect } from 'react';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import Sidebar from '../../shared/components/Sidebar.jsx';
import apiClient from '../../shared/api/apiClient.jsx';
import Loader from '../../shared/components/Loader.jsx';
import { FaChartLine, FaArrowUp, FaArrowDown } from 'react-icons/fa';

const MarketPrices = () => {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await apiClient.get('/system/market-prices');
        if (res.data.success) {
          setPrices(res.data.prices);
          setLastUpdated(res.data.lastUpdated);
        }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  const cropEmoji = { Cotton: '🌸', Wheat: '🌾', Rice: '🍚', Groundnut: '🥜', Maize: '🌽', Vegetables: '🥦', Fruits: '🍎' };

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8 lg:p-10">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 flex items-center space-x-3">
              <FaChartLine className="text-primary-500" /><span>Live Market Prices</span>
            </h1>
            <p className="text-slate-400 mt-1 text-sm">
              Today's reference rates for major crops · Last updated: {lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Recently'}
            </p>
          </div>
          {loading ? <Loader message="Fetching market rates..." /> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {prices.map((item, i) => (
                <div key={i} className="glass-card p-6 flex items-center space-x-5 hover:shadow-glass-hover transition-all">
                  <div className="text-5xl">{cropEmoji[item.crop] || '🌿'}</div>
                  <div className="flex-1">
                    <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">{item.crop}</h3>
                    <p className="text-3xl font-black text-primary-600 dark:text-primary-400 mt-1">
                      Rs. {item.pricePerUnit}
                      <span className="text-base font-semibold text-slate-400 ml-1">/{item.unit}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-1">MSP Benchmark · Farmgate Price</p>
                  </div>
                  <div className="text-primary-400">
                    <FaArrowUp className="text-2xl" />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="glass-card p-5 text-xs text-slate-400 text-center">
            ⚠️ Prices shown are indicative market benchmark rates. Actual transaction prices may vary by region, quality, and direct negotiation between parties.
          </div>
        </div>
      </main>
    </div>
  );
};

export default MarketPrices;
