import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../shared/api/apiClient.jsx';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import Loader from '../../shared/components/Loader.jsx';
import Sidebar from '../../shared/components/Sidebar.jsx';
import {
  FaArrowLeft, FaStar, FaMapMarkerAlt, FaShoppingCart,
  FaTrash, FaCheck, FaTimes, FaUser, FaSeedling,
  FaRobot, FaCalendarAlt, FaMoneyBillWave, FaMobileAlt, FaCreditCard, FaQrcode
} from 'react-icons/fa';
import { getStates, getDistricts, getVillages } from '../../shared/data/indiaData.js';

const ProductDetailsPage = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Gallery active image
  const [activeImage, setActiveImage] = useState('');

  // Order & Payment state
  const [orderForm, setOrderForm] = useState({
    quantityOrdered: 1,
    state: user?.address?.state || '',
    district: user?.address?.district || '',
    village: user?.address?.village || '',
    pincode: user?.address?.pincode || '',
  });
  const [paymentMethod, setPaymentMethod] = useState(''); // 'COD' | 'GPAY' | 'PHONEPE'
  const [upiLink, setUpiLink] = useState(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Review state
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  // Fetch product detail on mount
  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/products/details/${productId}`);
      if (res.data.success) {
        setProduct(res.data.product);
        if (res.data.product.images?.length > 0) {
          setActiveImage(res.data.product.images[0]);
        }
      } else {
        setError('Failed to load crop details.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to retrieve crop details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [productId]);

  // Handle Order form changes
  const handleOrderFormChange = (key, value) => {
    setOrderForm(prev => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  // Validate Order
  const validateOrderForm = () => {
    const errors = {};
    const pincodeRegex = /^\d{6}$/;

    if (!orderForm.quantityOrdered) {
      errors.quantityOrdered = 'Quantity is required';
    } else if (Number(orderForm.quantityOrdered) <= 0) {
      errors.quantityOrdered = 'Quantity must be greater than 0';
    } else if (product && Number(orderForm.quantityOrdered) > product.quantity) {
      errors.quantityOrdered = `Quantity cannot exceed available stock (${product.quantity} ${product.unit})`;
    }

    if (!orderForm.state || !orderForm.state.trim()) {
      errors.state = 'State is required';
    }
    if (!orderForm.district || !orderForm.district.trim()) {
      errors.district = 'District is required';
    }
    if (!orderForm.village || !orderForm.village.trim()) {
      errors.village = 'Village / Area is required';
    }
    if (!orderForm.pincode || !orderForm.pincode.trim()) {
      errors.pincode = 'Pincode is required';
    } else if (!pincodeRegex.test(orderForm.pincode)) {
      errors.pincode = 'Pincode must be exactly 6 digits';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Place Order
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError('');
    setOrderSuccess('');
    setUpiLink(null);

    const isValid = validateOrderForm();
    if (!isValid) {
      setOrderError('Please correct the validation errors below.');
      return;
    }

    if (!paymentMethod) {
      setOrderError('Please select a payment method before confirming order.');
      return;
    }

    setOrderSubmitting(true);
    try {
      const res = await apiClient.post('/payments/orders/create-with-payment', {
        productId: product._id,
        quantity: Number(orderForm.quantityOrdered),
        deliveryAddress: {
          state: orderForm.state,
          district: orderForm.district,
          village: orderForm.village,
          pincode: orderForm.pincode,
        },
        paymentMethod,
      });
      if (res.data.success) {
        if (paymentMethod === 'GPAY' || paymentMethod === 'PHONEPE') {
          setOrderSuccess(`🎉 Payment Successful via ${paymentMethod === 'GPAY' ? 'Google Pay' : 'PhonePe'}! Order #${res.data.order._id.slice(-6)} submitted to Admin Panel (Status: Pending Admin Approval).`);
        } else {
          setOrderSuccess(`Order #${res.data.order._id.slice(-6)} placed with Cash on Delivery (COD)! Submitted to Admin Panel (Status: Pending Admin Approval).`);
        }
        // Refresh product stock
        fetchProductDetails();
      }
    } catch (err) {
      setOrderError(err.response?.data?.message || 'Order creation failed.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  // Submit Review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    if (!newReview.comment.trim()) {
      setReviewError('Review comment cannot be empty.');
      return;
    }

    setReviewSubmitting(true);
    try {
      const res = await apiClient.post(`/products/${product._id}/review`, {
        rating: newReview.rating,
        comment: newReview.comment,
      });
      if (res.data.success) {
        setReviewSuccess('Review posted successfully!');
        setNewReview({ rating: 5, comment: '' });
        // Refresh product reviews
        fetchProductDetails();
      }
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Delete product (Farmer only)
  const handleDeleteProduct = async () => {
    if (!window.confirm('Are you sure you want to permanently remove this crop listing?')) return;
    try {
      const res = await apiClient.delete(`/products/${product._id}`);
      if (res.data.success) {
        alert('Listing removed successfully.');
        navigate('/dashboard');
      }
    } catch (err) {
      alert('Delete failed.');
    }
  };

  // Admin Verification
  const handleAdminVerify = async (action) => {
    if (!window.confirm(`Are you sure you want to ${action} this crop listing?`)) return;
    try {
      const res = await apiClient.put(`/admin/products/${product._id}/verify`, { action });
      if (res.data.success) {
        alert(`Listing has been ${action}ed!`);
        fetchProductDetails();
      }
    } catch (err) {
      alert('Action failed.');
    }
  };

  // Calculate rating distributions
  const getRatingDistribution = () => {
    if (!product?.reviews || product.reviews.length === 0) return { breakdown: {}, total: 0 };
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    product.reviews.forEach(r => {
      const rate = Math.round(r.rating);
      if (breakdown[rate] !== undefined) {
        breakdown[rate] += 1;
      }
    });
    return { breakdown, total: product.reviews.length };
  };

  const { breakdown, total } = getRatingDistribution();

  // Price calculations
  const price = product?.price || 0;
  const qty = Number(orderForm.quantityOrdered) || 0;
  const subTotal = price * qty;
  const gstAmount = Math.round(subTotal * 0.05);
  const grandTotal = subTotal + gstAmount;

  const isOwner = product?.farmer === user?._id;
  const isAdmin = user?.role === 'admin';
  const isBuyer = user?.role === 'buyer';

  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5003';

  if (loading) {
    return (
      <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-8 lg:p-10 relative">
          <Loader message="Fetching listing specifications..." />
        </main>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-8 lg:p-10 relative">
          <div className="max-w-xl mx-auto mt-10 p-6 glass-card text-center space-y-4">
            <div className="p-4 bg-red-100 text-red-600 dark:bg-red-950/30 rounded-full w-16 h-16 flex items-center justify-center mx-auto text-2xl">
              <FaTimes />
            </div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Error Occurred</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{error || 'Crop details could not be loaded.'}</p>
            <button onClick={() => navigate('/dashboard')} className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold text-sm">
              Back to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
      <Sidebar />

      <main className="flex-1 overflow-y-auto p-6 lg:p-10 relative">
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-300">

          {/* Header */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center space-x-2 text-slate-600 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 font-bold transition-all text-sm"
            >
              <FaArrowLeft className="text-xs" />
              <span>Back to Listings</span>
            </button>
            <span className={`px-3 py-1 rounded-full text-xs font-black capitalize ${product.status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-950/50' :
              product.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-950/50' :
                'bg-amber-100 text-amber-700 dark:bg-amber-950/50'
              }`}>
              {product.status} Listing
            </span>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* Left Column: Image Gallery (Flipkart Style) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="glass-card p-4 flex flex-col items-center justify-center bg-white dark:bg-black border border-slate-200/50 dark:border-slate-800 rounded-3xl relative overflow-hidden group shadow-premium">

                {/* Category Floating Badge */}
                <span className="absolute top-4 left-4 z-10 px-3 py-1 bg-primary-500 text-white text-xs font-black rounded-full shadow-md shadow-primary-500/20 uppercase tracking-wider">
                  {product.category}
                </span>

                {/* Main Large Image */}
                <div className="h-80 w-full overflow-hidden rounded-2xl flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
                  {activeImage && activeImage !== '/uploads/placeholder.png' ? (
                    <img
                      src={`${baseUrl}${activeImage}`}
                      alt={product.title || product.cropName}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="text-slate-300 dark:text-slate-700 text-8xl">🌾</div>
                  )}
                </div>
              </div>

              {/* Thumbnails Gallery */}
              {product.images?.length > 1 && (
                <div className="flex space-x-3 overflow-x-auto pb-2 justify-center">
                  {product.images.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setActiveImage(img)}
                      className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all bg-white dark:bg-slate-800 flex-shrink-0 ${activeImage === img ? 'border-primary-500 scale-105 shadow-md shadow-primary-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                    >
                      <img src={`${baseUrl}${img}`} alt={`Thumbnail ${index}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Spec Sheet & Actions */}
            <div className="lg:col-span-7 space-y-6">

              {/* Product title & ratings summary */}
              <div className="space-y-2">
                {product.cropName && (
                  <span className="inline-block px-2.5 py-1 bg-primary-100 text-primary-700 dark:bg-primary-950/40 dark:text-primary-400 text-xs font-bold rounded-lg uppercase">
                    Crop: {product.cropName}
                  </span>
                )}
                <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 leading-tight">
                  {product.title || product.cropName}
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {/* Green Star Badge */}
                  <div className="flex items-center space-x-1 bg-green-600 dark:bg-green-700 text-white font-bold px-2 py-0.5 rounded-lg text-xs">
                    <span>{product.averageRating || '0.0'}</span>
                    <FaStar className="text-[10px]" />
                  </div>
                  <span className="text-slate-400 font-semibold">
                    ({product.reviews?.length || 0} reviews)
                  </span>

                  <span className="text-slate-300 dark:text-slate-700">|</span>

                  <div className="flex items-center space-x-1 text-slate-500 dark:text-slate-400 font-medium">
                    <FaMapMarkerAlt className="text-primary-500" />
                    <span>{product.location?.village}, {product.location?.district}, {product.location?.state}</span>
                  </div>
                </div>
              </div>

              {/* Price Details Comparison Card */}
              <div className="glass-card p-5 bg-white dark:bg-black border border-slate-200/50 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
                <div className="flex items-baseline space-x-3">
                  <span className="text-3xl font-black text-primary-600 dark:text-primary-400">
                    Rs. {product.price}
                  </span>
                  <span className="text-sm font-semibold text-slate-400 dark:text-slate-500">
                    per {product.unit}
                  </span>
                </div>

                {/* AI pricing references */}
                {(product.aiPriceSuggested || product.marketPriceReference) && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-900 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {product.aiPriceSuggested && (
                      <div className="flex items-center space-x-3 p-3 bg-primary-50/50 dark:bg-primary-950/10 rounded-xl border border-primary-100/20">
                        <FaRobot className="text-primary-500 text-xl" />
                        <div>
                          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">AI Suggested Price</p>
                          <p className="text-sm font-black text-slate-700 dark:text-slate-300">Rs. {product.aiPriceSuggested}/{product.unit}</p>
                        </div>
                      </div>
                    )}
                    {product.marketPriceReference && (
                      <div className="flex items-center space-x-3 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800/40">
                        <FaSeedling className="text-emerald-500 text-xl" />
                        <div>
                          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Market Price Reference</p>
                          <p className="text-sm font-black text-slate-700 dark:text-slate-300">Rs. {product.marketPriceReference}/{product.unit}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Value Listing Badge */}
                {product.aiPriceSuggested && product.price <= product.aiPriceSuggested && (
                  <div className="px-3 py-2 bg-emerald-500/10 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-xl flex items-center space-x-2">
                    <FaCheck className="text-xs" />
                    <span>🔥 Great Value: Seller price is cheaper than or equal to AI Suggested standard rates!</span>
                  </div>
                )}
              </div>

              {/* Seller details & description */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="glass-card p-4 space-y-2 border border-slate-200/50 dark:border-slate-800/50">
                  <h4 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Seller Information</h4>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-100 dark:bg-primary-950/50 rounded-full flex items-center justify-center text-primary-600 dark:text-primary-400">
                      <FaUser />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{product.farmerName}</p>
                      <p className="text-xs text-slate-400">Farmer Owner</p>
                    </div>
                  </div>
                </div>

                <div className="glass-card p-4 space-y-2 border border-slate-200/50 dark:border-slate-800/50">
                  <h4 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Listing Stock</h4>
                  <div>
                    <p className="text-lg font-black text-slate-700 dark:text-slate-200">
                      {product.quantity} {product.unit} Available
                    </p>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${product.quantity < 50 ? 'bg-rose-500' : product.quantity < 150 ? 'bg-amber-500' : 'bg-primary-500'
                          }`}
                        style={{ width: `${Math.min((product.quantity / 500) * 100, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="glass-card p-5 space-y-2 border border-slate-200/50 dark:border-slate-800">
                <h4 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Crop Details / Description</h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Dynamic Action Section */}
              {isBuyer && product.status === 'approved' && (
                <div className="glass-card p-6 bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg space-y-6">
                  <div className="border-b border-slate-100 dark:border-slate-900 pb-3 flex items-center space-x-2">
                    <FaShoppingCart className="text-primary-500 text-lg" />
                    <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-200">Order Crop Listing</h3>
                  </div>

                  {orderError && <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-xl">{orderError}</div>}
                  {orderSuccess && <div className="p-3.5 bg-primary-50 border border-primary-200 text-primary-700 text-xs font-bold rounded-xl">{orderSuccess}</div>}

                  <form onSubmit={handlePlaceOrder} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Quantity to Order (per {product.unit})</label>
                      <input
                        type="number"
                        min={1}
                        max={product.quantity}
                        value={orderForm.quantityOrdered}
                        onChange={e => handleOrderFormChange('quantityOrdered', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm font-semibold"
                        required
                      />
                      {fieldErrors.quantityOrdered && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.quantityOrdered}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">DELIVERY STATE</label>
                        <select
                          value={orderForm.state}
                          onChange={e => {
                            handleOrderFormChange('state', e.target.value);
                            handleOrderFormChange('district', '');
                            handleOrderFormChange('village', '');
                          }}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm"
                          required
                        >
                          <option value="">Select State</option>
                          {getStates().map(st => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                        {fieldErrors.state && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.state}</p>}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">DELIVERY DISTRICT</label>
                        <select
                          value={orderForm.district}
                          onChange={e => {
                            handleOrderFormChange('district', e.target.value);
                            handleOrderFormChange('village', '');
                          }}
                          disabled={!orderForm.state}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm disabled:opacity-50"
                          required
                        >
                          <option value="">Select District</option>
                          {getDistricts(orderForm.state).map(dt => (
                            <option key={dt} value={dt}>{dt}</option>
                          ))}
                        </select>
                        {fieldErrors.district && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.district}</p>}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">VILLAGE / LOCALITY</label>
                        <select
                          value={orderForm.village}
                          onChange={e => handleOrderFormChange('village', e.target.value)}
                          disabled={!orderForm.district}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm disabled:opacity-50"
                          required
                        >
                          <option value="">Select Village / Taluka</option>
                          {getVillages(orderForm.state, orderForm.district).map(vl => (
                            <option key={vl} value={vl}>{vl}</option>
                          ))}
                        </select>
                        {fieldErrors.village && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.village}</p>}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">PINCODE</label>
                        <input
                          value={orderForm.pincode}
                          onChange={e => handleOrderFormChange('pincode', e.target.value)}
                          placeholder="6-digit PIN code"
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm"
                          required
                        />
                        {fieldErrors.pincode && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.pincode}</p>}
                      </div>
                    </div>

                    {/* Invoice Calculator Breakdown */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-800 text-sm space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Subtotal:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">Rs. {subTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">GST Tax (5%):</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">Rs. {gstAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-base">
                        <span className="font-extrabold text-slate-800 dark:text-slate-200">Grand Total:</span>
                        <span className="font-black text-primary-600 dark:text-primary-400">Rs. {grandTotal.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Select Payment Method Section */}
                    <div className="space-y-3 pt-2">
                      <label className="block text-xs font-black uppercase text-slate-400 tracking-wider">
                        Select Payment Method <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* 1. Cash on Delivery (COD) */}
                        <div
                          onClick={() => setPaymentMethod('COD')}
                          className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                            paymentMethod === 'COD'
                              ? 'border-2 border-primary-500 bg-primary-50/50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 shadow-md ring-2 ring-primary-500/20'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-black hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <FaMoneyBillWave className="text-lg text-emerald-500" />
                            <input type="radio" name="paymentMethod" checked={paymentMethod === 'COD'} readOnly className="accent-primary-500" />
                          </div>
                          <div className="mt-2">
                            <p className="font-bold text-xs">Cash on Delivery</p>
                            <p className="text-[10px] text-slate-400">Pay cash upon delivery</p>
                          </div>
                        </div>

                        {/* 2. Google Pay (GPay) */}
                        <div
                          onClick={() => setPaymentMethod('GPAY')}
                          className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                            paymentMethod === 'GPAY'
                              ? 'border-2 border-primary-500 bg-primary-50/50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 shadow-md ring-2 ring-primary-500/20'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-black hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <FaMobileAlt className="text-lg text-sky-500" />
                            <input type="radio" name="paymentMethod" checked={paymentMethod === 'GPAY'} readOnly className="accent-primary-500" />
                          </div>
                          <div className="mt-2">
                            <p className="font-bold text-xs">Google Pay</p>
                            <p className="text-[10px] text-slate-400">Instant UPI payment</p>
                          </div>
                        </div>

                        {/* 3. PhonePe */}
                        <div
                          onClick={() => setPaymentMethod('PHONEPE')}
                          className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                            paymentMethod === 'PHONEPE'
                              ? 'border-2 border-primary-500 bg-primary-50/50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 shadow-md ring-2 ring-primary-500/20'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-black hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <FaCreditCard className="text-lg text-purple-500" />
                            <input type="radio" name="paymentMethod" checked={paymentMethod === 'PHONEPE'} readOnly className="accent-primary-500" />
                          </div>
                          <div className="mt-2">
                            <p className="font-bold text-xs">PhonePe</p>
                            <p className="text-[10px] text-slate-400">UPI & QR payment</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* UPI Deep Link Modal / Alert */}
                    {upiLink && (
                      <div className="p-4 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-2xl space-y-3">
                        <div className="flex items-center space-x-2 text-sky-700 dark:text-sky-300 font-bold text-sm">
                          <FaQrcode className="text-lg" />
                          <span>Complete UPI Payment</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Click below to launch your UPI App ({paymentMethod}) for Rs. {grandTotal.toLocaleString()}:
                        </p>
                        <a
                          href={upiLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                        >
                          Open {paymentMethod === 'GPAY' ? 'Google Pay' : 'PhonePe'} App
                        </a>
                      </div>
                    )}

                    {/* Flipkart Orange Purchase Button */}
                    <button
                      type="submit"
                      disabled={!paymentMethod || orderSubmitting || product.quantity === 0 || !!orderSuccess}
                      className="w-full py-4 bg-[#fb641b] hover:bg-[#e05310] text-white font-extrabold uppercase rounded-xl shadow-lg hover:shadow-orange-500/25 transition-all active:scale-[0.98] disabled:opacity-50 text-sm tracking-wider cursor-pointer"
                    >
                      {orderSubmitting ? 'Placing Order...' : orderSuccess ? 'Order Placed & Confirmed ✓' : `Confirm Order · Rs. ${grandTotal.toLocaleString()}`}
                    </button>
                  </form>
                </div>
              )}

              {/* 2. OWNER ACTIONS PANEL */}
              {isOwner && (
                <div className="glass-card p-5 bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-2xl space-y-4">
                  <div className="flex items-center space-x-2 text-primary-500">
                    <FaCheck className="text-sm" />
                    <span className="font-bold text-slate-700 dark:text-slate-300">Owner Action Hub</span>
                  </div>
                  <p className="text-xs text-slate-400">You are the publisher of this crop listing. If the price or stock is outdated, you may delete this listing and list it again.</p>

                  <button
                    onClick={handleDeleteProduct}
                    className="w-full py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl shadow-md transition-all active:scale-[0.98] text-sm flex items-center justify-center space-x-2"
                  >
                    <FaTrash />
                    <span>Delete Listing</span>
                  </button>
                </div>
              )}

              {/* 3. ADMIN REVIEW PANEL */}
              {isAdmin && product.status === 'pending' && (
                <div className="glass-card p-6 bg-white dark:bg-black border border-amber-200 dark:border-amber-950/40 rounded-3xl space-y-4 shadow-lg shadow-amber-500/5">
                  <div className="flex items-center space-x-2 text-amber-500">
                    <FaSeedling className="text-lg animate-bounce" />
                    <h3 className="text-lg font-extrabold">Awaiting Administrative Approval</h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Inspect the crop photo, described harvest quality, and verification records above. Confirm if the pricing is reasonable relative to the AI suggestion.</p>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => handleAdminVerify('approve')}
                      className="py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-md active:scale-95 text-sm"
                    >
                      Approve listing
                    </button>
                    <button
                      onClick={() => handleAdminVerify('reject')}
                      className="py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-md active:scale-95 text-sm"
                    >
                      Reject Listing
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Ratings & Reviews Section */}
          <div className="glass-card p-6 lg:p-8 bg-white dark:bg-black border border-slate-200/50 dark:border-slate-800 rounded-3xl space-y-8">
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
              Customer Ratings & Reviews
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center border-b border-slate-100 dark:border-slate-900 pb-6">

              {/* Big aggregate score */}
              <div className="text-center md:border-r border-slate-100 dark:border-slate-900 space-y-2 py-4">
                <p className="text-5xl font-black text-slate-800 dark:text-slate-100">{product.averageRating || '0.0'}</p>
                <div className="flex items-center justify-center space-x-0.5 text-amber-400 text-lg">
                  {[...Array(5)].map((_, i) => (
                    <FaStar key={i} className={i < Math.floor(product.averageRating || 0) ? 'text-amber-400' : 'text-slate-200 dark:text-slate-800'} />
                  ))}
                </div>
                <p className="text-xs text-slate-400 font-semibold">{total} Global Ratings</p>
              </div>

              {/* Progress bars */}
              <div className="col-span-2 space-y-2 max-w-md mx-auto w-full">
                {[5, 4, 3, 2, 1].map(stars => {
                  const count = breakdown[stars] || 0;
                  const percentage = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div key={stars} className="flex items-center text-xs text-slate-500 font-bold space-x-3">
                      <span className="w-4">{stars}★</span>
                      <div className="flex-1 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-green-500 h-full rounded-full"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="w-6 text-right text-slate-400">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* List of customer reviews */}
            <div className="space-y-6">
              {product.reviews && product.reviews.length > 0 ? (
                product.reviews.map((rev) => (
                  <div key={rev._id} className="border-b border-slate-100 dark:border-slate-900/50 pb-5 last:border-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {/* Rating pill */}
                        <div className="flex items-center space-x-0.5 bg-green-600 dark:bg-green-700 text-white font-bold px-1.5 py-0.5 rounded text-[10px]">
                          <span>{rev.rating}</span>
                          <FaStar className="text-[8px]" />
                        </div>
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          {rev.buyerName}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 font-semibold flex items-center space-x-1">
                        <FaCalendarAlt className="text-[10px]" />
                        <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                      {rev.comment}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-slate-400 text-sm">
                  No comments or feedback listed for this listing yet.
                </div>
              )}
            </div>

            {/* Buyer review posting form */}
            {isBuyer && product.status === 'approved' && (
              <div className="pt-6 border-t border-slate-100 dark:border-slate-900 space-y-4">
                <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">
                  Rate & Review this Crop
                </h4>

                {reviewError && <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl">{reviewError}</div>}
                {reviewSuccess && <div className="p-3 bg-primary-50 text-primary-700 text-xs font-bold rounded-xl">{reviewSuccess}</div>}

                <form onSubmit={handleSubmitReview} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Select Rating (Stars)</label>
                    <div className="flex space-x-2">
                      {[1, 2, 3, 4, 5].map(stars => (
                        <button
                          type="button"
                          key={stars}
                          onClick={() => setNewReview(prev => ({ ...prev, rating: stars }))}
                          className="text-2xl transition-all hover:scale-110"
                        >
                          <FaStar className={stars <= newReview.rating ? 'text-amber-400' : 'text-slate-200 dark:text-slate-800'} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Write your comment review</label>
                    <textarea
                      rows={3}
                      placeholder="Share your experience with the crop quality, delivery, or communication with the farmer..."
                      value={newReview.comment}
                      onChange={e => setNewReview(prev => ({ ...prev, comment: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm resize-none"
                      required
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-md disabled:opacity-50 text-sm"
                  >
                    {reviewSubmitting ? 'Posting Review...' : 'Post Review'}
                  </button>
                </form>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default ProductDetailsPage;
