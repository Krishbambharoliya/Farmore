import React, { useState, useEffect } from 'react';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import Sidebar from '../../shared/components/Sidebar.jsx';
import apiClient from '../../shared/api/apiClient.jsx';
import Loader from '../../shared/components/Loader.jsx';
import { FaCloudSun, FaThermometerHalf, FaTint, FaWind, FaSearch } from 'react-icons/fa';

const Weather = () => {
  const { user } = useAuth();
  const addressParts = [user?.address?.district, user?.address?.state, 'India'].filter(Boolean);
  const userDefaultLoc = addressParts.length > 0 ? addressParts.join(', ') : 'Nagpur, Maharashtra, India';
  const [weather, setWeather] = useState(null);
  const [district, setDistrict] = useState(userDefaultLoc);
  const [searchInput, setSearchInput] = useState(userDefaultLoc);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [lastSelected, setLastSelected] = useState('');

  const fetchWeather = async (d, lat = null, lon = null) => {
    if (!d) return;
    setLoading(true);
    setError('');
    try {
      let url = `/system/weather/${encodeURIComponent(d)}`;
      if (lat && lon) {
        url += `?lat=${lat}&lon=${lon}`;
      }
      const res = await apiClient.get(url);
      if (res.data.success) {
        setWeather(res.data.weather);
      }
    } catch (err) {
      console.error(err);
      setWeather(null);
      setError(err.response?.data?.message || 'Could not retrieve weather insights for this location.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWeather(district || 'General'); }, []);

  // Debounce autocomplete searches
  useEffect(() => {
    if (!searchInput.trim() || searchInput === lastSelected) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setSuggestionsLoading(true);
      setError('');
      try {
        const res = await apiClient.get('/system/weather/search/autocomplete', {
          params: { q: searchInput }
        });
        if (res.data.success) {
          setSuggestions(res.data.results);
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error(err);
        setSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [searchInput, lastSelected]);

  // Close suggestions dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.autocomplete-container')) {
        setSuggestions([]);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (item) => {
    setSearchInput(item.display_name);
    setLastSelected(item.display_name);
    setSuggestions([]);
    setDistrict(item.display_name);
    fetchWeather(item.display_name, item.lat, item.lon);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchInput.trim()) {
      setError('Please type a location name.');
      setWeather(null);
      return;
    }
    setDistrict(searchInput);
    fetchWeather(searchInput);
    setSuggestions([]);
  };

  const conditionIcon = (c = '') => {
    if (c.toLowerCase().includes('rain') || c.toLowerCase().includes('shower') || c.toLowerCase().includes('drizzle')) return '🌧';
    if (c.toLowerCase().includes('cloud') || c.toLowerCase().includes('overcast')) return '⛅';
    if (c.toLowerCase().includes('sunny') || c.toLowerCase().includes('warm') || c.toLowerCase().includes('clear')) return '☀️';
    return '🌤';
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8 lg:p-10">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 flex items-center space-x-3">
              <FaCloudSun className="text-amber-400" /><span>Weather Forecast</span>
            </h1>
            <p className="text-slate-400 mt-1 text-sm">Localized agricultural weather insights and farming tips</p>
          </div>

          {/* Search Bar */}
          <div className="relative autocomplete-container">
            <form onSubmit={handleSearch} className="flex space-x-3">
              <div className="relative flex-1">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                  placeholder="Enter location (e.g. Nagpur, Maharashtra, India)..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" />
              </div>
              <button type="submit" className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all">
                Check
              </button>
            </form>

            {/* Suggestions Dropdown */}
            {(suggestionsLoading || suggestions.length > 0) && (
              <div className="absolute z-50 left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {suggestionsLoading && (
                  <div className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                    Searching locations...
                  </div>
                )}
                {!suggestionsLoading && suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full text-left px-4 py-3 text-sm hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700/30 last:border-b-0 block transition-colors"
                  >
                    {item.display_name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 text-sm font-semibold text-red-600 bg-red-50 dark:bg-red-950/20 border border-red-200/50 rounded-xl">
              ⚠️ {error}
            </div>
          )}

          {loading ? <Loader message="Fetching weather data..." /> : weather ? (
            <div className="space-y-6">
              {/* Current Condition */}
              <div className="glass-card p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div>
                    <p className="text-sm font-semibold text-slate-400 mb-2">
                      {weather.district.toLowerCase().includes('district') || weather.district.includes(',') || weather.district.toLowerCase() === 'general'
                        ? weather.district
                        : `${weather.district} District`}
                    </p>
                    <div className="flex items-end space-x-4">
                      <span className="text-8xl font-black text-slate-800 dark:text-slate-100">{weather.temp}°</span>
                      <span className="text-4xl mb-2">🌡️</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {[
                      { icon: <FaTint className="text-blue-500" />, label: 'Humidity', value: `${weather.humidity}%` },
                      { icon: <span>🌧</span>, label: 'Rain Chance', value: `${weather.rain}%` },
                      { icon: <FaWind className="text-slate-400" />, label: 'Wind', value: `${weather.wind} km/h` },
                      { icon: <span>🌅</span>, label: 'Sunrise', value: weather.sunrise },
                      { icon: <span>🌇</span>, label: 'Sunset', value: weather.sunset },
                    ].map((item, i) => (
                      <div key={i} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center">
                        <div className="text-xl mb-1">{item.icon}</div>
                        <p className="text-xs text-slate-400">{item.label}</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 7-Day Forecast */}
              <div className="glass-card p-6">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-5">7-Day Forecast</h3>
                <div className="grid grid-cols-7 gap-3">
                  {weather.forecast?.map((day, i) => (
                    <div key={i} className="text-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                      <p className="text-xs font-bold text-slate-400">{day.day}</p>
                      <div className="text-2xl my-2">{conditionIcon(day.condition)}</div>
                      <p className="text-sm font-black text-slate-700 dark:text-slate-200">{day.temp}°</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Farming Tips */}
              {weather.tips?.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-4">🌿 Farming Advisory Tips</h3>
                  <div className="space-y-3">
                    {weather.tips.map((tip, i) => (
                      <div key={i} className="flex items-start space-x-3 p-3 bg-primary-50 dark:bg-primary-950/20 border border-primary-200/30 rounded-xl">
                        <span className="text-primary-500 font-bold text-lg mt-0.5">✓</span>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400">No weather data available for this location.</div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Weather;
