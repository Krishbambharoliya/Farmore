import React, { useState, useEffect } from 'react';
import apiClient from '../../shared/api/apiClient.jsx';
import Loader from '../../shared/components/Loader.jsx';
import Sidebar from '../../shared/components/Sidebar.jsx';
import {
  FaWallet, FaArrowDown, FaArrowUp, FaDownload,
  FaFileInvoice, FaCheckCircle
} from 'react-icons/fa';

const FarmerWallet = () => {
  const [walletData, setWalletData] = useState({ balance: 0, transactions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/payments/farmer/wallet');
      if (res.data.success) {
        setWalletData({
          balance: res.data.balance || 0,
          transactions: res.data.transactions || [],
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load wallet data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  const handleDownloadInvoice = (fileUrl) => {
    if (!fileUrl) {
      alert('Invoice file not ready.');
      return;
    }
    const fullUrl = fileUrl.startsWith('http') ? fileUrl : `${baseUrl}${fileUrl}`;
    window.open(fullUrl, '_blank');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="max-w-5xl mx-auto space-y-8">

          {/* Header */}
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center space-x-3">
              <FaWallet className="text-black-500" />
              <span>Farmer Earnings & Wallet</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-300 mt-1 text-sm">
              Real-time balance, credited earnings, platform settlements, and invoice downloads.
            </p>
          </div>

          {loading ? (
            <Loader message="Fetching wallet statement..." />
          ) : error ? (
            <div className="p-4 bg-red-50 text-red-600 rounded-xl font-bold text-sm text-center">{error}</div>
          ) : (
            <>
              {/* Prominent Wallet Balance Card */}
              <div className="glass-card p-8 bg-gradient-to-br from-emerald-500 to-emerald-700 dark:from-emerald-950 dark:to-black text-white dark:text-white rounded-3xl shadow-xl space-y-4 relative overflow-hidden border border-emerald-400 dark:border-emerald-900">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-100 dark:text-emerald-300">Available Wallet Balance</span>
                    <h2 className="text-5xl font-black mt-2 tracking-tight text-white dark:text-white font-mono">
                      Rs. {walletData.balance.toLocaleString()}
                    </h2>
                  </div>
                  <div className="p-4 bg-white/20 dark:bg-emerald-900/40 backdrop-blur-md rounded-2xl border border-white/30 dark:border-emerald-700">
                    <FaWallet className="text-4xl text-white dark:text-emerald-300" />
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-xs text-emerald-50 dark:text-emerald-200 pt-2 border-t border-emerald-400/40 dark:border-emerald-800">
                  <FaCheckCircle className="text-emerald-200 dark:text-emerald-400" />
                  <span className="font-semibold">Platform Settlements automatically credited upon Admin Order Approval</span>
                </div>
              </div>

              {/* Transaction History Section */}
              <div className="space-y-4">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                  <FaFileInvoice className="text-emerald-500" />
                  <span>Transaction & Payout History</span>
                </h3>

                {walletData.transactions.length === 0 ? (
                  <div className="glass-card p-12 text-center text-slate-500 dark:text-slate-400 space-y-2">
                    <FaWallet className="text-4xl mx-auto text-slate-400 dark:text-slate-600" />
                    <p className="font-bold text-slate-900 dark:text-white">No transactions recorded yet.</p>
                    <p className="text-xs">Once orders are approved by Admin, payouts will appear here.</p>
                  </div>
                ) : (
                  <div className="glass-card overflow-hidden bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-zinc-900/80 text-xs font-black uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Description</th>
                            <th className="px-6 py-4">Amount</th>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4 text-center">Invoice</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-900 dark:text-white font-medium">
                          {walletData.transactions.map((tx) => (
                            <tr key={tx._id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/50 transition-colors">
                              <td className="px-6 py-4">
                                {tx.type === 'CREDIT' ? (
                                  <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs rounded-lg flex items-center gap-1 w-fit">
                                    <FaArrowDown className="text-emerald-600 dark:text-emerald-400" /> CREDIT
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 font-extrabold text-xs rounded-lg flex items-center gap-1 w-fit">
                                    <FaArrowUp className="text-red-600 dark:text-red-400" /> DEBIT
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                                {tx.description || `Credit for Order #${tx.order?._id?.slice(-6) || ''}`}
                              </td>
                              <td className="px-6 py-4 font-black text-emerald-700 dark:text-emerald-400">
                                +Rs. {tx.amount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
                                {new Date(tx.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 text-center">
                                {tx.invoice?.fileUrl ? (
                                  <button
                                    onClick={() => handleDownloadInvoice(tx.invoice.fileUrl)}
                                    className="px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-500 hover:text-white text-slate-900 dark:text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 mx-auto cursor-pointer"
                                  >
                                    <FaDownload /> Download Invoice
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">—</span>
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
            </>
          )}

        </div>
      </main>
    </div>
  );
};

export default FarmerWallet;
