import React, { useState, useEffect } from 'react';
import apiClient from '../../shared/api/apiClient.jsx';
import Loader from '../../shared/components/Loader.jsx';
import Sidebar from '../../shared/components/Sidebar.jsx';
import {
  FaCheckCircle, FaMoneyBillWave, FaClock, FaFilter,
  FaFileInvoice, FaMobileAlt, FaCreditCard, FaSearch
} from 'react-icons/fa';

const AdminPayments = () => {
  const [paymentsData, setPaymentsData] = useState({
    summary: { totalCollectedAmount: 0, pendingCodAmount: 0, pendingApprovalsCount: 0 },
    orders: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  // Filters
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchAdminPayments = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/payments/admin/payments?method=${methodFilter}&status=${statusFilter}`);
      if (res.data.success) {
        setPaymentsData({
          summary: res.data.summary,
          orders: res.data.orders,
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payments data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminPayments();
  }, [methodFilter, statusFilter]);

  const handleApproveOrder = async (orderId) => {
    if (!window.confirm('Approve this order & mark Delivered? This will credit the farmer wallet and generate the PDF invoice.')) {
      return;
    }
    setActionLoading(orderId);
    try {
      const res = await apiClient.put(`/payments/admin/orders/${orderId}/approve`);
      if (res.data.success) {
        alert(res.data.message || 'Order approved successfully!');
        fetchAdminPayments();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve order.');
    } finally {
      setActionLoading(null);
    }
  };

  const getMethodBadge = (method) => {
    switch (method) {
      case 'COD':
        return <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold rounded-lg text-xs flex items-center gap-1"><FaMoneyBillWave /> COD</span>;
      case 'GPAY':
        return <span className="px-2.5 py-1 bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold rounded-lg text-xs flex items-center gap-1"><FaMobileAlt /> GPay</span>;
      case 'PHONEPE':
        return <span className="px-2.5 py-1 bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold rounded-lg text-xs flex items-center gap-1"><FaCreditCard /> PhonePe</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-lg text-xs">{method}</span>;
    }
  };

  const getStatusBadge = (orderStatus, paymentStatus) => {
    if (orderStatus === 'DELIVERED' || orderStatus === 'APPROVED') {
      return <span className="px-2.5 py-1 bg-emerald-500 text-white font-extrabold rounded-lg text-xs">APPROVED / DELIVERED</span>;
    }
    if (orderStatus === 'PENDING_ADMIN_APPROVAL') {
      return <span className="px-2.5 py-1 bg-amber-500 text-white font-extrabold rounded-lg text-xs animate-pulse">PENDING APPROVAL</span>;
    }
    return <span className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-lg text-xs">{orderStatus}</span>;
  };

  const filteredOrders = paymentsData.orders.filter((ord) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      ord._id.toLowerCase().includes(term) ||
      ord.buyerName.toLowerCase().includes(term) ||
      ord.farmerName.toLowerCase().includes(term) ||
      ord.productTitle.toLowerCase().includes(term)
    );
  });

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="max-w-7xl mx-auto space-y-8">
          
          {/* Header */}
          <div>
            <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 flex items-center space-x-3">
              <FaFileInvoice className="text-primary-500" />
              <span>Payments & Financial Clearances</span>
            </h1>
            <p className="text-slate-400 mt-1 text-sm">
              Admin audit panel: verify payments, approve deliveries, and trigger farmer wallet payouts.
            </p>
          </div>

          {/* Top Summary Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Total Collected Amount */}
            <div className="glass-card p-6 bg-gradient-to-br from-emerald-50 to-emerald-100/30 dark:from-emerald-950/40 dark:to-black border border-emerald-200 dark:border-emerald-900 rounded-3xl shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Total Collected</span>
                <div className="p-3 bg-emerald-500 text-white rounded-2xl shadow-md">
                  <FaCheckCircle className="text-xl" />
                </div>
              </div>
              <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-3">
                Rs. {paymentsData.summary.totalCollectedAmount.toLocaleString()}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Confirmed payments processed across platform</p>
            </div>

            {/* Pending COD Amount */}
            <div className="glass-card p-6 bg-gradient-to-br from-amber-50 to-amber-100/30 dark:from-amber-950/40 dark:to-black border border-amber-200 dark:border-amber-900 rounded-3xl shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">Pending COD Collection</span>
                <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-md">
                  <FaMoneyBillWave className="text-xl" />
                </div>
              </div>
              <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-3">
                Rs. {paymentsData.summary.pendingCodAmount.toLocaleString()}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Awaiting delivery verification & cash collection</p>
            </div>

            {/* Pending Approvals Count */}
            <div className="glass-card p-6 bg-gradient-to-br from-sky-50 to-sky-100/30 dark:from-sky-950/40 dark:to-black border border-sky-200 dark:border-sky-900 rounded-3xl shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">Pending Approvals</span>
                <div className="p-3 bg-sky-500 text-white rounded-2xl shadow-md">
                  <FaClock className="text-xl" />
                </div>
              </div>
              <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-3">
                {paymentsData.summary.pendingApprovalsCount} Orders
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Orders requiring Admin approval & payout clearance</p>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="glass-card p-6 bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-bold text-sm">
                <FaFilter className="text-primary-500" />
                <span>Filter Payments:</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                {/* Method Filter */}
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-zinc-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="ALL">All Payment Methods</option>
                  <option value="COD">Cash on Delivery (COD)</option>
                  <option value="GPAY">Google Pay (GPay)</option>
                  <option value="PHONEPE">PhonePe</option>
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-zinc-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">Pending Admin Approval</option>
                  <option value="PAID">Payment Paid</option>
                  <option value="DELIVERED">Approved / Delivered</option>
                </select>

                {/* Search Input */}
                <div className="relative flex-1 sm:w-64">
                  <FaSearch className="absolute left-3 top-3 text-slate-400 text-xs" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by ID, Buyer, Farmer..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payments Table */}
          {loading ? (
            <Loader message="Fetching payment registers..." />
          ) : error ? (
            <div className="p-4 bg-red-50 text-red-600 rounded-xl font-bold text-sm text-center">{error}</div>
          ) : filteredOrders.length === 0 ? (
            <div className="glass-card p-12 text-center text-slate-400 space-y-2">
              <FaFileInvoice className="text-4xl mx-auto text-slate-300 dark:text-slate-700" />
              <p className="font-bold">No payment records found matching criteria.</p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-zinc-900/80 text-xs font-black uppercase text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-6 py-4">Order ID</th>
                      <th className="px-6 py-4">Buyer</th>
                      <th className="px-6 py-4">Farmer</th>
                      <th className="px-6 py-4">Crop Item</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Payment Method</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300 font-medium">
                    {filteredOrders.map((ord) => (
                      <tr key={ord._id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/50 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-xs text-primary-600 dark:text-primary-400">
                          #{ord._id.slice(-8)}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-100">{ord.buyerName}</td>
                        <td className="px-6 py-4">{ord.farmerName}</td>
                        <td className="px-6 py-4 font-semibold">{ord.productTitle} ({ord.quantityOrdered})</td>
                        <td className="px-6 py-4 font-black text-slate-800 dark:text-slate-100">
                          Rs. {(ord.grandTotal || ord.totalPrice || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4">{getMethodBadge(ord.paymentMethod)}</td>
                        <td className="px-6 py-4">{getStatusBadge(ord.orderStatus, ord.paymentStatus)}</td>
                        <td className="px-6 py-4 text-xs text-slate-400">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {ord.orderStatus !== 'DELIVERED' && ord.orderStatus !== 'APPROVED' && ord.orderStatus !== 'completed' ? (
                            <button
                              onClick={() => handleApproveOrder(ord._id)}
                              disabled={actionLoading === ord._id}
                              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                            >
                              {actionLoading === ord._id ? 'Approving...' : 'Approve / Mark Delivered'}
                            </button>
                          ) : (
                            <span className="text-xs font-bold text-emerald-500 flex items-center justify-center gap-1">
                              <FaCheckCircle /> Cleared
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default AdminPayments;
