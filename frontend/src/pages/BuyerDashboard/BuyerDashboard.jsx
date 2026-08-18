import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../../shared/api/apiClient.jsx';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import Loader from '../../shared/components/Loader.jsx';
import Modal from '../../shared/components/Modal.jsx';
import HomePageSection from '../../shared/components/HomePageSection.jsx';
import { FaSearch, FaShoppingCart, FaStar, FaMapMarkerAlt, FaFileInvoice, FaComments, FaTruck, FaCheckCircle, FaFilter } from 'react-icons/fa';
import { getStates, getDistricts, getVillages } from '../../shared/data/indiaData.js';

const BuyerDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('explore');

  useEffect(() => {
    if (location.pathname.includes('/buyer/cart')) {
      setActiveTab('orders');
    } else if (location.pathname.includes('/buyer/chats')) {
      setActiveTab('chat');
    } else {
      setActiveTab('explore');
    }
  }, [location.pathname]);

  useEffect(() => {
    const buyerTabs = document.getElementById('buyer-tabs');
    if (buyerTabs) {
      buyerTabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeTab]);

  const [filters, setFilters] = useState({ search: '', state: '', district: '', category: '' });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [orderModal, setOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({ quantityOrdered: 1, state: user?.address?.state || '', district: user?.address?.district || '', village: user?.address?.village || '', pincode: user?.address?.pincode || '' });
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [chatOrderId, setChatOrderId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatMsg, setChatMsg] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const validateOrderForm = () => {
    const errors = {};
    const pincodeRegex = /^\d{6}$/;

    if (!orderForm.quantityOrdered) {
      errors.quantityOrdered = 'Quantity is required';
    } else if (Number(orderForm.quantityOrdered) <= 0) {
      errors.quantityOrdered = 'Quantity must be greater than 0';
    } else if (selectedProduct && Number(orderForm.quantityOrdered) > selectedProduct.quantity) {
      errors.quantityOrdered = `Quantity cannot exceed available stock (${selectedProduct.quantity} ${selectedProduct.unit})`;
    }

    if (!orderForm.state || !orderForm.state.trim()) {
      errors.state = 'State is required';
    }

    if (!orderForm.district || !orderForm.district.trim()) {
      errors.district = 'District is required';
    }

    if (!orderForm.village || !orderForm.village.trim()) {
      errors.village = 'Village is required';
    }

    if (!orderForm.pincode || !orderForm.pincode.trim()) {
      errors.pincode = 'Pincode is required';
    } else if (!pincodeRegex.test(orderForm.pincode)) {
      errors.pincode = 'Pincode must be exactly 6 digits';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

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

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.state) params.append('state', filters.state);
      if (filters.district) params.append('district', filters.district);
      if (filters.category) params.append('category', filters.category);
      const res = await apiClient.get(`/products?${params.toString()}`);
      if (res.data.success) setProducts(res.data.products);
    } catch (err) { console.error(err); }
  };

  const fetchOrders = async () => {
    try {
      const res = await apiClient.get('/orders');
      if (res.data.success) setMyOrders(res.data.orders);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchProducts(), fetchOrders()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProducts();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');

    const isValid = validateOrderForm();
    if (!isValid) {
      setError('Please correct the validation errors in the fields below.');
      return;
    }

    setOrderSubmitting(true);
    try {
      const res = await apiClient.post('/orders', {
        productId: selectedProduct._id,
        quantityOrdered: Number(orderForm.quantityOrdered),
        ...orderForm,
      });
      if (res.data.success) {
        setInfo('Order placed! Awaiting farmer approval.');
        setOrderModal(false);
        fetchOrders();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Order failed.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handlePayment = async (orderId) => {
    const ref = `PAY-${Date.now()}-SIM`;
    try {
      const res = await apiClient.post(`/orders/${orderId}/pay`, { paymentRef: ref });
      if (res.data.success) {
        alert(`Payment successful! Invoice generated. Ref: ${ref}`);
        fetchOrders();
      }
    } catch (err) { alert(err.response?.data?.message || 'Payment failed.'); }
  };

  const handleCompleteOrder = async (orderId) => {
    try {
      const res = await apiClient.put(`/orders/${orderId}/complete`);
      if (res.data.success) { alert('Order marked as received! You can now review the crop.'); fetchOrders(); }
    } catch (err) { alert('Could not complete order.'); }
  };

  const handleViewDetails = async (orderId) => {
    try {
      const res = await apiClient.get(`/orders/${orderId}`);
      if (res.data.success && res.data.bill?.invoicePath) {
        let baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5003';
        if (baseUrl.endsWith('/api')) {
          baseUrl = baseUrl.slice(0, -4);
        }
        const url = `${baseUrl}${res.data.bill.invoicePath}`;
        window.open(url, '_blank');
      } else {
        alert('Invoice not found or still generating.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not retrieve order details.');
    }
  };


  const openChat = async (orderId) => {
    setChatOrderId(orderId);
    setChatLoading(true);
    try {
      const res = await apiClient.get(`/chats/${orderId}`);
      if (res.data.success) setChatMessages(res.data.chats);
    } catch (err) {
      setChatMessages([]);
    } finally {
      setChatLoading(false);
    }
  };

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatMsg.trim()) return;
    try {
      const res = await apiClient.post('/chats', { orderId: chatOrderId, message: chatMsg });
      if (res.data.success) {
        setChatMessages(prev => [...prev, res.data.chat]);
        setChatMsg('');
      }
    } catch (err) { alert(err.response?.data?.message || 'Message failed.'); }
  };

  const statusBadge = (status) => {
    const map = {
      pending: 'bg-amber-100 text-amber-700', approved: 'bg-blue-100 text-blue-700',
      paid: 'bg-emerald-100 text-emerald-700', in_transit: 'bg-violet-100 text-violet-700',
      delivered: 'bg-sky-100 text-sky-700', completed: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-700',
    };
    return `px-2.5 py-1 rounded-full text-xs font-bold ${map[status] || 'bg-slate-100 text-slate-600'}`;
  };

  if (loading) return <Loader message="Loading Marketplace..." />;

  return (
    <div className="space-y-8">
      {/* Home Page Section (Hero, Weather Card, Updates, & Agriculture News) */}
      <HomePageSection />

      {/* Header */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100">Crop Marketplace</h1>
        <p className="text-slate-500 mt-1">Find verified, fresh crops directly from verified farmers near you.</p>
      </div>

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearch} className="glass-card p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-1">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={filters.search} onChange={e => setFilters(p => ({...p, search: e.target.value}))}
              placeholder="Search crops..." 
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" />
          </div>
          <input value={filters.state} onChange={e => setFilters(p => ({...p, state: e.target.value}))}
            placeholder="Filter by State"
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" />
          <input value={filters.district} onChange={e => setFilters(p => ({...p, district: e.target.value}))}
            placeholder="Filter by District"
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" />
          <button type="submit"
            className="flex items-center justify-center space-x-2 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all">
            <FaFilter /><span>Search Crops</span>
          </button>
        </div>
      </form>

      {/* Tabs */}
      <div id="buyer-tabs" className="glass-card overflow-hidden">
        <div className="flex border-b border-slate-200/50 dark:border-slate-800">
          {[['explore', 'Browse Crops'], ['orders', 'My Orders']].map(([key, label]) => (
            <button key={key} onClick={() => {
              if (key === 'explore') navigate('/dashboard');
              else if (key === 'orders') navigate('/buyer/cart');
            }}
              className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === key ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {label}{key === 'orders' ? ` (${myOrders.length})` : ` (${products.length})`}
            </button>
          ))}
          {chatOrderId && (
            <button onClick={() => navigate('/buyer/chats')}
              className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'chat' ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-slate-500'}`}>
              💬 Chat
            </button>
          )}
        </div>

        {/* Explore Tab */}
        {activeTab === 'explore' && (
          <div className="p-6">
            {products.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <FaSearch className="text-5xl mx-auto mb-3 text-slate-200" />
                <p>No approved crop listings found. Try different filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {products.map(p => (
                  <div 
                    key={p._id} 
                    onClick={() => navigate(`/product/${p._id}`)}
                    className="border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden hover:shadow-lg hover:border-primary-200 dark:hover:border-primary-800 transition-all group cursor-pointer bg-white dark:bg-slate-900"
                  >
                    <div className="h-44 bg-gradient-to-br from-primary-50 to-emerald-50 dark:from-slate-800 dark:to-slate-700 relative overflow-hidden">
                      {p.images?.[0] && p.images[0] !== '/uploads/placeholder.png' ? (
                        <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:5003'}${p.images[0]}`} alt={p.title || p.cropName} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="flex items-center justify-center h-full text-6xl text-primary-200">🌾</div>
                      )}
                      <span className="absolute top-3 right-3 px-2.5 py-1 bg-white/90 dark:bg-slate-800/90 text-primary-700 dark:text-primary-400 text-xs font-bold rounded-full capitalize">{p.category}</span>
                    </div>
                    <div className="p-4">
                      <h5 className="font-bold text-slate-800 dark:text-slate-100 mb-1 hover:text-primary-600 transition-colors">
                        {p.title || p.cropName}
                      </h5>
                      <div className="flex items-center space-x-1 text-amber-400 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <FaStar key={i} className={`text-xs ${i < Math.floor(p.averageRating) ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'}`} />
                        ))}
                        <span className="text-xs text-slate-400 ml-1">({p.reviews?.length})</span>
                      </div>
                      <div className="flex items-center space-x-1 text-slate-400 text-xs mb-3">
                        <FaMapMarkerAlt className="text-primary-500" />
                        <span>{p.location?.village}, {p.location?.district}, {p.location?.state}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xl font-black text-primary-600 dark:text-primary-400">Rs. {p.price}</p>
                          <p className="text-xs text-slate-400">per {p.unit} · Stock: {p.quantity}</p>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/product/${p._id}`); }}
                          className="flex items-center space-x-2 px-4 py-2 bg-[#fb641b] hover:bg-[#e05310] text-white text-sm font-bold rounded-xl transition-all shadow-sm">
                          <FaShoppingCart />
                          <span>Details</span>
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 mt-2">By: {p.farmerName}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="p-6">
            {myOrders.length === 0 ? (
              <div className="text-center py-10 text-slate-400">No orders placed yet.</div>
            ) : (
              <div className="space-y-4">
                {myOrders.map(o => (
                  <div key={o._id} className="border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <h5 className="font-bold text-slate-800 dark:text-slate-100 text-lg">{o.productTitle}</h5>
                        <p className="text-sm text-slate-500">From: {o.farmerName} · Qty: {o.quantityOrdered}</p>
                        <p className="text-sm font-bold text-primary-600 dark:text-primary-400">Total: Rs. {o.totalPrice}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className={statusBadge(o.orderStatus)}>{o.orderStatus.replace('_', ' ')}</span>

                        {/* Pay button when approved */}
                        {o.orderStatus === 'approved' && (
                          <button onClick={() => handlePayment(o._id)}
                            className="flex items-center space-x-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-all">
                            <span>💳 Pay Now</span>
                          </button>
                        )}

                        {/* Chat button */}
                        {['approved', 'paid', 'in_transit', 'delivered', 'completed'].includes(o.orderStatus) && (
                          <button onClick={() => { openChat(o._id); setActiveTab('chat'); }}
                            className="flex items-center space-x-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition-all">
                            <FaComments /><span>Chat</span>
                          </button>
                        )}

                        {/* Mark Delivered */}
                        {o.orderStatus === 'in_transit' && (
                          <button onClick={() => handleCompleteOrder(o._id)}
                            className="flex items-center space-x-1 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-all">
                            <FaCheckCircle /><span>Mark Received</span>
                          </button>
                        )}

                        {/* Download Invoice */}
                        {o.orderStatus !== 'pending' && o.orderStatus !== 'cancelled' && (
                          <button onClick={() => handleViewDetails(o._id)} className="flex items-center space-x-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-200 text-xs font-bold rounded-xl transition-all">
                            <FaFileInvoice /><span>View Details</span>
                          </button>
                        )}
                      </div>
                    </div>
                    {o.trackingNumber && (
                      <div className="mt-3 p-3 bg-violet-50 dark:bg-violet-950/20 rounded-xl flex items-center space-x-2 text-xs">
                        <FaTruck className="text-violet-500" />
                        <span className="text-slate-600 dark:text-slate-300">Tracking: <strong className="font-mono">{o.trackingNumber}</strong></span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Chat Tab */}
        {activeTab === 'chat' && chatOrderId && (
          <div className="p-6 flex flex-col h-[500px]">
            {chatLoading ? <Loader message="Loading messages..." /> : (
              <>
                <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2">
                  {chatMessages.length === 0 && (
                    <div className="text-center text-slate-400 mt-8">No messages yet. Start the conversation!</div>
                  )}
                  {chatMessages.map((msg, i) => {
                    const isMine = msg.sender === user?._id;
                    return (
                      <div key={i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${isMine ? 'bg-primary-500 text-white rounded-tr-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-sm'}`}>
                          {msg.message}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <form onSubmit={sendChatMessage} className="flex space-x-3">
                  <input value={chatMsg} onChange={e => setChatMsg(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" />
                  <button type="submit" className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all">Send</button>
                </form>
              </>
            )}
          </div>
        )}
      </div>

      {/* Order Placement Modal */}
      <Modal isOpen={orderModal} onClose={() => { setOrderModal(false); setFieldErrors({}); }} title={`Order: ${selectedProduct?.title || selectedProduct?.cropName}`}>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200/50 text-red-600 text-xs font-bold rounded-xl">{error}</div>}
        {info && <div className="mb-4 p-3 bg-primary-50 border border-primary-200/50 text-primary-700 text-xs font-bold rounded-xl">{info}</div>}
        {selectedProduct && (
          <form onSubmit={handlePlaceOrder} className="space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-sm space-y-1">
              <p className="font-semibold text-slate-700 dark:text-slate-200">{selectedProduct.title || selectedProduct.cropName}</p>
              <p className="text-slate-400">Price: <strong className="text-primary-600">Rs. {selectedProduct.price}/{selectedProduct.unit}</strong></p>
              <p className="text-slate-400">Available Stock: <strong>{selectedProduct.quantity} {selectedProduct.unit}</strong></p>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Quantity to Order ({selectedProduct.unit})</label>
              <input type="number" min={1} max={selectedProduct.quantity} value={orderForm.quantityOrdered}
                onChange={e => handleOrderFormChange('quantityOrdered', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm" required />
              {fieldErrors.quantityOrdered && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.quantityOrdered}</p>}
              <p className="text-xs text-slate-400 mt-1">
                Total estimate: <strong className="text-primary-600">Rs. {(orderForm.quantityOrdered * selectedProduct.price).toLocaleString()}</strong>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Delivery State</label>
                <select
                  value={orderForm.state}
                  onChange={e => {
                    handleOrderFormChange('state', e.target.value);
                    handleOrderFormChange('district', '');
                    handleOrderFormChange('village', '');
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm"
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
                <label className="block text-xs font-bold text-slate-400 mb-1">Delivery District</label>
                <select
                  value={orderForm.district}
                  onChange={e => {
                    handleOrderFormChange('district', e.target.value);
                    handleOrderFormChange('village', '');
                  }}
                  disabled={!orderForm.state}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm disabled:opacity-50"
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
                <label className="block text-xs font-bold text-slate-400 mb-1">Village / Area</label>
                <select
                  value={orderForm.village}
                  onChange={e => handleOrderFormChange('village', e.target.value)}
                  disabled={!orderForm.district}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm disabled:opacity-50"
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
                <label className="block text-xs font-bold text-slate-400 mb-1">Pincode</label>
                <input
                  value={orderForm.pincode}
                  onChange={e => handleOrderFormChange('pincode', e.target.value)}
                  placeholder="6-digit PIN code"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-400 text-sm"
                  required
                />
                {fieldErrors.pincode && <p className="text-red-500 text-xs font-bold mt-1">{fieldErrors.pincode}</p>}
              </div>
            </div>
            <button type="submit" disabled={orderSubmitting}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 transition-all disabled:opacity-50">
              {orderSubmitting ? 'Placing Order...' : `Confirm Order · Rs. ${(orderForm.quantityOrdered * selectedProduct.price).toLocaleString()}`}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default BuyerDashboard;
