import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../../shared/api/apiClient.jsx';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import Loader from '../../shared/components/Loader.jsx';
import Modal from '../../shared/components/Modal.jsx';
import HomePageSection from '../../shared/components/HomePageSection.jsx';
import { FaSeedling, FaBoxOpen, FaShoppingCart, FaCloudSun, FaRobot, FaPlus, FaEdit, FaTrash, FaCheck, FaTruck, FaFileInvoice, FaDownload } from 'react-icons/fa';
import { getStates, getDistricts, getVillages } from '../../shared/data/indiaData.js';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [myProducts, setMyProducts] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [weather, setWeather] = useState(null);
  const [marketPrices, setMarketPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('products');
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    if (location.pathname.includes('/farmer/my-crops')) {
      setActiveTab('products');
      setShowUploadModal(false);
    } else if (location.pathname.includes('/farmer/orders')) {
      setActiveTab('orders');
      setShowUploadModal(false);
    } else if (location.pathname.includes('/farmer/upload-crop')) {
      setShowUploadModal(true);
    } else {
      setActiveTab('products'); // default
      setShowUploadModal(false);
    }
  }, [location.pathname]);
  const [geminiResult, setGeminiResult] = useState(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState('');
  const [formData, setFormData] = useState({
    cropName: '', title: '', description: '', category: 'grains', price: '', quantity: '',
    unit: 'kg', harvestDate: '', state: user?.address?.state || '', district: user?.address?.district || '',
    village: user?.address?.village || '',
  });
  const [images, setImages] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const validateCropForm = () => {
    const errors = {};
    if (!formData.cropName || !formData.cropName.trim()) {
      errors.cropName = 'Crop Name is required';
    } else if (formData.cropName.trim().length < 2) {
      errors.cropName = 'Crop Name must be at least 2 characters long';
    }

    if (formData.title && formData.title.trim().length > 0 && formData.title.trim().length < 3) {
      errors.title = 'Listing Title must be at least 3 characters long';
    }

    if (!formData.harvestDate) {
      errors.harvestDate = 'Harvest Date is required';
    }

    if (!formData.quantity) {
      errors.quantity = 'Quantity is required';
    } else if (Number(formData.quantity) <= 0) {
      errors.quantity = 'Quantity must be greater than 0';
    }

    if (!formData.state.trim()) {
      errors.state = 'State is required';
    }

    if (!formData.district.trim()) {
      errors.district = 'District is required';
    }

    if (!formData.village.trim()) {
      errors.village = 'Village / Area is required';
    }

    if (!formData.price) {
      errors.price = 'Price is required';
    } else if (Number(formData.price) <= 0) {
      errors.price = 'Price must be greater than 0';
    }

    if (!formData.description.trim()) {
      errors.description = 'Description is required';
    } else if (formData.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters long';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, ordersRes, weatherRes, pricesRes] = await Promise.all([
        apiClient.get('/products/farmer/my'),
        apiClient.get('/payments/farmer/orders'),
        apiClient.get(`/system/weather/${user?.address?.district || 'General'}`),
        apiClient.get('/system/market-prices'),
      ]);
      if (productsRes.data.success) setMyProducts(productsRes.data.products);
      if (ordersRes.data.success) setMyOrders(ordersRes.data.orders);
      if (weatherRes.data.success) setWeather(weatherRes.data.weather);
      if (pricesRes.data.success) setMarketPrices(pricesRes.data.prices);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGetGeminiAiSuggestion = async () => {
    if (
      !formData.category ||
      !formData.cropName ||
      !formData.quantity ||
      !formData.unit ||
      !formData.harvestDate ||
      !formData.state ||
      !formData.district ||
      !formData.village
    ) {
      setGeminiError('Please fill in Category, Crop Name, Quantity, Unit, Harvest Date, State, District, and Village first to get AI suggestion.');
      return;
    }

    setGeminiError('');
    setGeminiResult(null);
    setGeminiLoading(true);

    try {
      const res = await apiClient.post('/products/suggest-gemini-price', {
        category: formData.category,
        cropName: formData.cropName,
        title: formData.title,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        harvestDate: formData.harvestDate,
        state: formData.state,
        district: formData.district,
        village: formData.village,
        description: formData.description,
      });

      if (res.data.success) {
        setGeminiResult(res.data.data);
      } else {
        setGeminiError(res.data.message || 'Failed to retrieve AI suggestion.');
      }
    } catch (err) {
      console.error('Gemini AI Suggestion error:', err);
      setGeminiError(
        err.response?.data?.message ||
        'Gemini AI engine failed. Please check backend connection or Gemini API key configuration.'
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');

    const isValid = validateCropForm();
    if (!isValid) {
      setError('Please correct the validation errors in the fields below.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (!['state', 'district', 'village'].includes(k)) fd.append(k, v);
      });
      fd.append('state', formData.state);
      fd.append('district', formData.district);
      fd.append('village', formData.village);
      fd.append('aiPriceSuggested', aiSuggestion?.suggestedPrice || formData.price);
      if (images) Array.from(images).forEach(img => fd.append('images', img));

      const res = await apiClient.post('/products', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        setInfo('Crop listing submitted! Awaiting admin approval.');
        setShowUploadModal(false);
        setGeminiResult(null);
        setGeminiError('');
        setGeminiLoading(false);
        setFormData({
          cropName: '', title: '', description: '', category: 'grains', price: '', quantity: '',
          unit: 'kg', harvestDate: '', state: user?.address?.state || '', district: user?.address?.district || '',
          village: user?.address?.village || '',
        });
        fetchData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Remove this crop listing?')) return;
    try {
      await apiClient.delete(`/products/${id}`);
      fetchData();
    } catch (err) {
      alert('Delete failed.');
    }
  };

  const handleApproveOrder = async (orderId) => {
    try {
      const res = await apiClient.put(`/orders/${orderId}/approve`);
      if (res.data.success) { alert('Order approved! Buyer notified.'); fetchData(); }
    } catch (err) {
      alert(err.response?.data?.message || 'Approval failed.');
    }
  };

  const handleShipOrder = async (orderId) => {
    const tracking = prompt('Enter a tracking number (or leave blank for auto-generate):');
    try {
      const res = await apiClient.put(`/orders/${orderId}/ship`, { trackingNumber: tracking });
      if (res.data.success) { alert('Order marked as shipped!'); fetchData(); }
    } catch (err) {
      alert(err.response?.data?.message || 'Ship update failed.');
    }
  };

  const statusBadge = (status) => {
    const map = {
      pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50',
      approved: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50',
      paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50',
      in_transit: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50',
      delivered: 'bg-sky-100 text-sky-700',
      completed: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-700',
    };
    return `px-2.5 py-1 rounded-full text-xs font-bold ${map[status] || 'bg-slate-100 text-slate-600'}`;
  };

  if (loading) return <Loader message="Loading Farmer Dashboard..." />;

  return (
    <div className="space-y-8">
      {/* Home Page Section (Hero, Weather Card, Updates, & Agriculture News) */}
      <HomePageSection weatherData={weather} />

      {/* Quick Action & Stats Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            My Farm Operations
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user?.address?.village}, {user?.address?.district}, {user?.address?.state}
          </p>
        </div>
        <button
          onClick={() => navigate('/farmer/upload-crop')}
          className="flex items-center space-x-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/25 transition-all active:scale-[0.98]"
        >
          <FaPlus />
          <span>List New Crop</span>
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'My Crops', value: myProducts.length, icon: <FaSeedling />, color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-950', path: '/farmer/my-crops' },
          { label: 'Total Orders', value: myOrders.length, icon: <FaShoppingCart />, color: 'text-blue-600 bg-blue-100 dark:bg-blue-950', path: '/farmer/orders' },
          { label: 'Pending Approval', value: myProducts.filter(p => p.status === 'pending').length, icon: <FaBoxOpen />, color: 'text-amber-600 bg-amber-100 dark:bg-amber-950', path: '/farmer/my-crops' },
          { label: 'Completed', value: myOrders.filter(o => o.orderStatus === 'completed').length, icon: <FaCheck />, color: 'text-green-600 bg-green-100 dark:bg-green-950', path: '/farmer/orders' },
        ].map((stat, i) => (
          <div
            key={i}
            onClick={() => navigate(stat.path)}
            className="glass-card p-5 flex items-center space-x-4 cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all"
          >
            <div className={`p-3 rounded-xl text-xl ${stat.color}`}>{stat.icon}</div>
            <div>
              <p className="text-xs font-semibold text-slate-400">{stat.label}</p>
              <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Market Prices */}
      <div className="glass-card p-6">
        <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-4">Today's Market Prices</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {marketPrices.map((item, i) => (
            <div key={i} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{item.crop}</span>
              <span className="text-sm font-bold text-primary-600 dark:text-primary-400">
                Rs. {item.pricePerUnit}/{item.unit}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs: My Crops | Orders */}
      <div id="farmer-tabs" className="glass-card overflow-hidden">
        <div className="flex border-b border-slate-200/50 dark:border-slate-800">
          {['products', 'orders'].map(tab => (
            <button key={tab} onClick={() => {
              if (tab === 'products') navigate('/farmer/my-crops');
              else if (tab === 'orders') navigate('/farmer/orders');
            }}
              className={`flex-1 py-4 text-sm font-bold capitalize transition-all border-b-2 ${activeTab === tab ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {tab === 'products' ? `My Crops (${myProducts.length})` : `Orders (${myOrders.length})`}
            </button>
          ))}
        </div>

        {activeTab === 'products' && (
          <div className="p-6">
            {myProducts.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <FaSeedling className="text-5xl mx-auto mb-3 text-slate-200" />
                <p>No crops listed yet. Click "List New Crop" to get started!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myProducts.map(p => (
                  <div
                    key={p._id}
                    onClick={() => navigate(`/product/${p._id}`)}
                    className="border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden hover:shadow-md hover:border-primary-200 dark:hover:border-primary-800 transition-all cursor-pointer bg-white dark:bg-slate-900"
                  >
                    <div className="h-36 bg-gradient-to-br from-primary-50 to-emerald-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center">
                      {p.images?.[0] && p.images[0] !== '/uploads/placeholder.png' ? (
                        <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:5003'}${p.images[0]}`} alt={p.title} className="h-full w-full object-cover" />
                      ) : (
                        <FaSeedling className="text-5xl text-primary-300" />
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h5 className="font-bold text-slate-800 dark:text-slate-100">{p.title || p.cropName}</h5>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold capitalize ${p.status === 'approved' ? 'bg-green-100 text-green-700' : p.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                          {p.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mb-2">{p.category} · {p.quantity} {p.unit}</p>
                      <p className="text-lg font-black text-primary-600 dark:text-primary-400">Rs. {p.price}/{p.unit}</p>
                      {p.aiPriceSuggested && (
                        <p className="text-xs text-slate-400 mt-0.5">AI suggested: Rs. {p.aiPriceSuggested}</p>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); handleDeleteProduct(p._id); }}
                        className="mt-3 flex items-center space-x-1 text-xs text-red-500 hover:text-red-700 transition-colors">
                        <FaTrash /><span>Remove Listing</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="p-6 overflow-x-auto">
            {myOrders.length === 0 ? (
              <div className="text-center py-10 text-slate-400">No incoming orders yet.</div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 text-xs uppercase">
                    <th className="pb-3">Crop</th><th className="pb-3">Buyer</th>
                    <th className="pb-3">Qty</th><th className="pb-3">Value</th>
                    <th className="pb-3">Status</th><th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {myOrders.map(o => (
                    <tr key={o._id} className="text-slate-600 dark:text-slate-300">
                      <td className="py-3 font-semibold text-slate-800 dark:text-slate-100">{o.productTitle}</td>
                      <td className="py-3">{o.buyerName}</td>
                      <td className="py-3">{o.quantityOrdered}</td>
                      <td className="py-3 font-bold text-primary-600">Rs. {o.totalPrice}</td>
                      <td className="py-3"><span className={statusBadge(o.orderStatus)}>{o.orderStatus.replace('_', ' ')}</span></td>
                      <td className="py-3 text-right space-x-2">
                        {o.invoice?.fileUrl && (
                          <a
                            href={o.invoice.fileUrl.startsWith('http') ? o.invoice.fileUrl : `http://localhost:5000${o.invoice.fileUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center space-x-1 shadow-sm transition-all"
                          >
                            <FaDownload /><span>Invoice</span>
                          </a>
                        )}
                        {o.orderStatus === 'pending' && (
                          <button onClick={() => handleApproveOrder(o._id)}
                            className="px-3 py-1 bg-primary-500 text-white rounded-lg text-xs font-bold">
                            Approve
                          </button>
                        )}
                        {o.orderStatus === 'paid' && (
                          <button onClick={() => handleShipOrder(o._id)}
                            className="px-3 py-1 bg-violet-500 text-white rounded-lg text-xs font-bold flex items-center space-x-1">
                            <FaTruck /><span>Mark Shipped</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Upload Crop Modal */}
      <Modal isOpen={showUploadModal} onClose={() => { navigate('/dashboard'); setGeminiResult(null); setGeminiError(''); setGeminiLoading(false); setError(''); setFieldErrors({}); }} title="List New Crop" size="lg">
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200/50 text-red-600 text-xs font-bold rounded-xl">{error}</div>}
        {info && <div className="mb-4 p-3 bg-primary-50 border border-primary-200/50 text-primary-700 text-xs font-bold rounded-xl">{info}</div>}
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Category *</label>
              <select value={formData.category} onChange={e => handleFormChange('category', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm">
                {['grains', 'vegetables', 'fruits', 'pulses', 'fibers', 'oilseeds', 'others'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Crop Name *</label>
              <input type="text" placeholder="en crop name (e.g., Tomato, Potato, Onion, Wheat)" value={formData.cropName}
                onChange={e => handleFormChange('cropName', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" required />
              {fieldErrors.cropName && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.cropName}</p>}
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Listing Title (Optional)</label>
              <input type="text" placeholder="e.g., Fresh Organic Tomato - Grade A" value={formData.title}
                onChange={e => handleFormChange('title', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" />
              {fieldErrors.title && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Quantity *</label>
              <input type="number" placeholder="Enter available quantity" value={formData.quantity}
                onChange={e => handleFormChange('quantity', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" required />
              {fieldErrors.quantity && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.quantity}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Unit *</label>
              <select value={formData.unit} onChange={e => handleFormChange('unit', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm">
                {['kg', 'quintal', 'ton', 'dozen', 'others'].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Harvest Date *</label>
              <input type="date" value={formData.harvestDate} onChange={e => handleFormChange('harvestDate', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" required />
              {fieldErrors.harvestDate && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.harvestDate}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">State *</label>
              <select value={formData.state} onChange={e => {
                handleFormChange('state', e.target.value);
                handleFormChange('district', '');
                handleFormChange('village', '');
              }}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" required>
                <option value="">Select state</option>
                {getStates().map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              {fieldErrors.state && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.state}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">District *</label>
              <select value={formData.district} onChange={e => {
                handleFormChange('district', e.target.value);
                handleFormChange('village', '');
              }}
                disabled={!formData.state}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm disabled:opacity-50" required>
                <option value="">Select district</option>
                {getDistricts(formData.state).map(dt => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>
              {fieldErrors.district && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.district}</p>}
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Village *</label>
              <select value={formData.village} onChange={e => handleFormChange('village', e.target.value)}
                disabled={!formData.district}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm disabled:opacity-50" required>
                <option value="">Select village / taluka</option>
                {getVillages(formData.state, formData.district).map(vl => (
                  <option key={vl} value={vl}>{vl}</option>
                ))}
              </select>
              {fieldErrors.village && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.village}</p>}
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Description</label>
              <textarea rows={3} value={formData.description} onChange={e => handleFormChange('description', e.target.value)}
                placeholder="Describe crop quality, variety, harvest date, freshness, farming method, packaging, and any additional details buyers should know."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm resize-none" required />
              {fieldErrors.description && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.description}</p>}
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Crop Photos (Up to 5)</label>
              <input type="file" multiple accept="image/*" onChange={e => setImages(e.target.files)}
                className="w-full text-sm text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 transition-all" />
              <p className="text-[10px] text-slate-400 mt-1">Upload clear images of your crop from different angles.</p>
            </div>
          </div>

          {/* ✨ Gemini AI Price Suggestion */}
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">✨ Gemini AI Price Suggestion</span>
              </div>
              <button type="button" onClick={handleGetGeminiAiSuggestion} disabled={geminiLoading}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg transition-all disabled:opacity-50 active:scale-[0.98]">
                {geminiLoading ? 'Analyzing...' : 'Get Gemini AI Suggestion'}
              </button>
            </div>

            {/* Spinner */}
            {geminiLoading && (
              <div className="flex flex-col items-center justify-center py-4 space-y-2">
                <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-slate-400 font-semibold animate-pulse">Consulting Gemini AI pricing models...</p>
              </div>
            )}

            {/* Error Message */}
            {geminiError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-lg">
                ⚠️ {geminiError}
              </div>
            )}

            {/* Result Display */}
            {geminiResult && (
              <div className="pt-3 border-t border-emerald-100 dark:border-emerald-800/40 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Estimated Price Range</p>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{geminiResult.priceRange}</p>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Confidence Score</p>
                    <p className="text-lg font-black text-slate-700 dark:text-slate-200 mt-0.5">{geminiResult.confidence}</p>
                  </div>
                </div>

                <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <p>📈 <strong>Market Demand:</strong> {geminiResult.marketDemand}</p>
                  <p>🌦️ <strong>Weather Impact:</strong> {geminiResult.weatherImpact}</p>
                  <p>⏰ <strong>Best Selling Time:</strong> {geminiResult.bestSellingTime}</p>
                  <p>🎯 <strong>AI Recommendation:</strong> {geminiResult.recommendation}</p>
                  <p>💡 <strong>Price Basis:</strong> {geminiResult.priceReason}</p>
                  <p>🌿 <strong>Farmer Tip:</strong> {geminiResult.farmerTip}</p>
                </div>

                <div className="p-2.5 bg-emerald-100/50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 rounded-lg italic">
                  💡 {geminiResult.summary}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Your Price (₹ per unit) *</label>
            <input type="number" value={formData.price} onChange={e => handleFormChange('price', e.target.value)}
              placeholder="Enter your expected selling price"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" required />
            {fieldErrors.price && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.price}</p>}
          </div>

          <button type="submit" disabled={submitting}
            className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 transition-all disabled:opacity-50">
            {submitting ? 'Uploading Listing...' : 'Submit Crop for Approval'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default FarmerDashboard;
