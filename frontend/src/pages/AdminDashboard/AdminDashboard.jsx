import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../../shared/api/apiClient.jsx';
import Loader from '../../shared/components/Loader.jsx';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import { FaUserCheck, FaClipboardCheck, FaFileInvoice, FaUsers, FaArrowTrendUp, FaCircleCheck } from 'react-icons/fa6';

// Register ChartJS modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const AdminDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [pendingProducts, setPendingProducts] = useState([]);
  const [bills, setBills] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'products' | 'bills' | 'orders'

  useEffect(() => {
    if (location.pathname === '/admin/verify-users') {
      setActiveTab('users');
    } else if (location.pathname === '/admin/verify-products') {
      setActiveTab('products');
    } else if (location.pathname === '/admin/bills') {
      setActiveTab('bills');
    } else if (location.pathname === '/admin/orders') {
      setActiveTab('orders');
    } else if (location.pathname === '/dashboard') {
      setActiveTab('users');
    }
  }, [location.pathname]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, productsRes, billsRes, ordersRes] = await Promise.all([
        apiClient.get('/admin/dashboard'),
        apiClient.get('/admin/users/pending'),
        apiClient.get('/products?status=pending'),
        apiClient.get('/admin/bills'),
        apiClient.get('/admin/orders/pending'),
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (usersRes.data.success) setPendingUsers(usersRes.data.users);
      if (productsRes.data.success) setPendingProducts(productsRes.data.products);
      if (billsRes.data.success) setBills(billsRes.data.bills);
      if (ordersRes.data.success) setPendingOrders(ordersRes.data.orders);
    } catch (err) {
      setError('Failed to fetch admin panel resources.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleVerifyUser = async (id, action) => {
    try {
      const res = await apiClient.put(`/admin/users/${id}/verify`, { action });
      if (res.data.success) {
        alert(res.data.message);
        fetchAdminData();
      }
    } catch (err) {
      alert('Verification handler failed.');
    }
  };

  const handleVerifyProduct = async (id, action) => {
    try {
      const res = await apiClient.put(`/admin/products/${id}/verify`, { action });
      if (res.data.success) {
        alert(res.data.message);
        fetchAdminData();
      }
    } catch (err) {
      alert('Product approval action failed.');
    }
  };

  const handleVerifyOrder = async (id, action) => {
    try {
      const res = await apiClient.put(`/admin/orders/${id}/verify`, { action });
      if (res.data.success) {
        alert(res.data.message);
        fetchAdminData();
      }
    } catch (err) {
      alert('Order approval action failed.');
    }
  };

  if (loading) return <Loader message="Compiling Admin Dashboard Analytics..." />;
  if (error) return <div className="text-red-500 text-center py-10 font-bold">{error}</div>;

  // Chart configuration data
  const categoryChartData = {
    labels: stats?.categoryDistribution?.map((c) => c._id.toUpperCase()) || [],
    datasets: [
      {
        label: 'Crops Cataloged',
        data: stats?.categoryDistribution?.map((c) => c.count) || [],
        backgroundColor: [
          '#10B981', // green
          '#F59E0B', // amber
          '#3B82F6', // blue
          '#EC4899', // pink
          '#8B5CF6', // purple
          '#EF4444', // red
          '#64748B', // slate
        ],
        borderWidth: 1,
      },
    ],
  };

  const salesMonths = stats?.monthlySales?.map((m) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[m._id - 1] || `Month ${m._id}`;
  }) || [];

  const salesValues = stats?.monthlySales?.map((m) => m.sales) || [];

  const salesChartData = {
    labels: salesMonths.length > 0 ? salesMonths : ['Jul'],
    datasets: [
      {
        label: 'Sales Revenue (INR)',
        data: salesValues.length > 0 ? salesValues : [stats?.transactions?.totalRevenue || 0],
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="space-y-8">
      {/* Upper stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

        {/* Card 1 */}
        <div
          onClick={() => navigate('/admin/verify-users')}
          className="p-6 glass-card flex items-center space-x-4 cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all"
        >
          <div className="p-4 bg-emerald-100 text-emerald-600 dark:bg-emerald-950 rounded-2xl">
            <FaUsers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">Farmers / Buyers</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">
              {stats?.users?.totalFarmers} / {stats?.users?.totalBuyers}
            </h3>
          </div>
        </div>

        {/* Card 2 */}
        <div
          onClick={() => navigate('/admin/verify-users')}
          className="p-6 glass-card flex items-center space-x-4 cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all"
        >
          <div className="p-4 bg-amber-100 text-amber-600 dark:bg-amber-950 rounded-2xl">
            <FaUserCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">Pending Approvals</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">
              {stats?.users?.pendingFarmers + stats?.users?.pendingBuyers} Accounts
            </h3>
          </div>
        </div>

        {/* Card 3 */}
        <div
          onClick={() => navigate('/admin/verify-products')}
          className="p-6 glass-card flex items-center space-x-4 cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all"
        >
          <div className="p-4 bg-blue-100 text-blue-600 dark:bg-blue-950 rounded-2xl">
            <FaClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">Pending Crops</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">
              {stats?.products?.pendingProducts} Listings
            </h3>
          </div>
        </div>

        {/* Card 4 */}
        <div
          onClick={() => navigate('/admin/bills')}
          className="p-6 glass-card flex items-center space-x-4 cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all"
        >
          <div className="p-4 bg-rose-100 text-rose-600 dark:bg-rose-950 rounded-2xl">
            <FaArrowTrendUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">Total Turnover</p>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">
              Rs. {stats?.transactions?.totalRevenue}
            </h3>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="p-6 glass-card lg:col-span-2">
          <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Monthly Sales Analytics</h4>
          <div className="h-64 flex items-center justify-center">
            <Bar data={salesChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        <div className="p-6 glass-card">
          <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Crops Category Distribution</h4>
          <div className="h-64 flex items-center justify-center">
            {stats?.categoryDistribution?.length > 0 ? (
              <Pie data={categoryChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            ) : (
              <p className="text-sm text-slate-400">No crop categories mapped yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Administrative Task Hub Tabs */}
      <div id="admin-tabs" className="glass-card overflow-hidden">
        <div className="flex border-b border-slate-200/50 dark:border-slate-800">
          <button
            onClick={() => navigate('/admin/verify-users')}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'users'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
          >
            Pending Users ({pendingUsers.length})
          </button>
          <button
            onClick={() => navigate('/admin/verify-products')}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'products'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
          >
            Pending Crop Approvals ({pendingProducts.length})
          </button>
          <button
            onClick={() => navigate('/admin/orders')}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'orders'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
          >
            Approve Orders ({pendingOrders.length})
          </button>
          <button
            onClick={() => navigate('/admin/bills')}
            className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'bills'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
          >
            Tax Invoice Logs ({bills.length})
          </button>
        </div>

        {/* Tab 1: Pending User Verification Requests */}
        {activeTab === 'users' && (
          <div className="p-6 overflow-x-auto">
            {pendingUsers.length === 0 ? (
              <div className="text-center py-8 text-slate-400">All registered user profiles are validated!</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Contact</th>
                    <th className="pb-3">Region</th>
                    <th className="pb-3">Details</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {pendingUsers.map((u) => (
                    <tr key={u._id} className="text-slate-600 dark:text-slate-300">
                      <td className="py-4 font-semibold text-slate-800 dark:text-slate-100">{u.name}</td>
                      <td className="py-4 capitalize">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${u.role === 'farmer' ? 'bg-green-100 text-green-700 dark:bg-green-950/40' : 'bg-blue-100 text-blue-700 dark:bg-blue-950/40'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-4">{u.email}<br />{u.phone}</td>
                      <td className="py-4">{u.address?.district}, {u.address?.state}</td>
                      <td className="py-4 text-xs">
                        {u.role === 'farmer' ? `Land: ${u.landSize} Acres` : `Company: ${u.companyName || 'N/A'}, GSTIN: ${u.gstNo || 'N/A'}`}
                      </td>
                      <td className="py-4 text-right space-x-2">
                        <button
                          onClick={() => handleVerifyUser(u._id, 'approve')}
                          className="px-3 py-1.5 bg-primary-500 text-white rounded-lg text-xs font-bold shadow-sm"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleVerifyUser(u._id, 'reject')}
                          className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold shadow-sm"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 2: Pending Crop Approvals */}
        {activeTab === 'products' && (
          <div className="p-6 overflow-x-auto">
            {pendingProducts.length === 0 ? (
              <div className="text-center py-8 text-slate-400">All submitted crop listings have been processed.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                    <th className="pb-3">Farmer</th>
                    <th className="pb-3">Crop Title</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Quantity</th>
                    <th className="pb-3">Target Price</th>
                    <th className="pb-3">AI / Market Price Ref</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {pendingProducts.map((p) => (
                    <tr key={p._id} className="text-slate-600 dark:text-slate-300">
                      <td className="py-4 font-semibold text-slate-800 dark:text-slate-100">{p.farmerName}</td>
                      <td className="py-4">
                        <span 
                          onClick={() => navigate(`/product/${p._id}`)} 
                          className="font-bold text-primary-600 hover:text-primary-700 hover:underline cursor-pointer transition-colors"
                        >
                          {p.title || p.cropName}
                        </span>
                      </td>
                      <td className="py-4 capitalize">{p.category}</td>
                      <td className="py-4">{p.quantity} {p.unit}</td>
                      <td className="py-4 font-bold text-primary-600 dark:text-primary-400">Rs. {p.price}/{p.unit}</td>
                      <td className="py-4 text-xs text-slate-400">
                        AI: Rs. {p.aiPriceSuggested}/{p.unit}<br />
                        Mkt: Rs. {p.marketPriceReference}/{p.unit}
                      </td>
                      <td className="py-4 text-right space-x-2">
                        <button
                          onClick={() => handleVerifyProduct(p._id, 'approve')}
                          className="px-3 py-1.5 bg-primary-500 text-white rounded-lg text-xs font-bold"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleVerifyProduct(p._id, 'reject')}
                          className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 3: Tax Invoices Logs */}
        {activeTab === 'orders' && (
          <div className="p-6 overflow-x-auto">
            {pendingOrders.length === 0 ? (
              <div className="text-center py-8 text-slate-400">No pending orders to approve.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                    <th className="pb-3">Order ID</th>
                    <th className="pb-3">Buyer</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {pendingOrders.map((o) => (
                    <tr key={o._id} className="text-slate-600 dark:text-slate-300">
                      <td className="py-4 font-mono">{o._id}</td>
                      <td className="py-4">{o.buyer?.name || o.buyerName || 'Unknown'}</td>
                      <td className="py-4">Rs. {o.totalPrice}</td>
                      <td className="py-4 text-right space-x-2">
                        <button
                          onClick={() => handleVerifyOrder(o._id, 'approve')}
                          className="px-3 py-1.5 bg-primary-500 text-white rounded-lg text-xs font-bold"
                        >Approve</button>
                        <button
                          onClick={() => handleVerifyOrder(o._id, 'reject')}
                          className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold"
                        >Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {activeTab === 'bills' && (
          <div className="p-6 overflow-x-auto">
            {bills.length === 0 ? (
              <div className="text-center py-8 text-slate-400">No payment transaction invoices compiled yet.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                    <th className="pb-3">Invoice No</th>
                    <th className="pb-3">Buyer Company</th>
                    <th className="pb-3">Farmer</th>
                    <th className="pb-3">Tax Base Subtotal</th>
                    <th className="pb-3">GST Value (5%)</th>
                    <th className="pb-3 font-bold">Grand Total</th>
                    <th className="pb-3 text-right">Invoice File</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {bills.map((b) => (
                    <tr key={b._id} className="text-slate-600 dark:text-slate-300">
                      <td className="py-4 font-mono font-bold text-slate-800 dark:text-slate-100">{b.billNumber}</td>
                      <td className="py-4">
                        {b.buyer?.name}<br />
                        <span className="text-xs text-slate-400">{b.buyer?.companyName || 'Wholesale Buyer'}</span>
                      </td>
                      <td className="py-4">{b.farmer?.name}</td>
                      <td className="py-4">Rs. {b.subTotal}</td>
                      <td className="py-4">Rs. {b.gstAmount}</td>
                      <td className="py-4 font-bold text-slate-900 dark:text-slate-200">Rs. {b.grandTotal}</td>
                      <td className="py-4 text-right">
                        {b.invoicePath ? (
                          <a
                            href={`${import.meta.env.VITE_API_URL || 'http://localhost:5003'}${b.invoicePath}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-primary-50 hover:text-primary-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 rounded-lg text-xs font-bold transition-all"
                          >
                            <FaFileInvoice />
                            <span>Download PDF</span>
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Pending assembly</span>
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
    </div>
  );
};

export default AdminDashboard;
