import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import {
  MdDashboard,
  MdChevronLeft,
  MdChevronRight
} from 'react-icons/md';
import {
  FaUserCheck,
  FaClipboardCheck,
  FaFileInvoice,
  FaCloudSun,
  FaStore,
  FaShoppingCart,
  FaComments,
  FaSignOutAlt,
  FaChartLine,
  FaSeedling,
  FaSun,
  FaMoon,
  FaWallet
} from 'react-icons/fa';

const Sidebar = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  // Define Links based on Role
  const links = {
    admin: [
      { path: '/dashboard', name: t('navbar.dashboard'), icon: <MdDashboard /> },
      { path: '/admin/payments', name: 'Payments & Approvals', icon: <FaFileInvoice /> },
      { path: '/admin/verify-users', name: t('navbar.approveUsers'), icon: <FaUserCheck /> },
      { path: '/admin/verify-products', name: t('navbar.approveCrops'), icon: <FaClipboardCheck /> },
    ],
    farmer: [
      { path: '/dashboard', name: t('navbar.dashboard'), icon: <MdDashboard /> },
      { path: '/farmer/upload-crop', name: t('navbar.listCrop'), icon: <FaSeedling /> },
      { path: '/farmer/my-crops', name: t('navbar.myCrops'), icon: <FaStore /> },
      { path: '/farmer/wallet', name: 'Wallet', icon: <FaWallet /> },
      { path: '/farmer/orders', name: t('navbar.activeOrders'), icon: <FaShoppingCart /> },
      { path: '/market-prices', name: t('navbar.marketPrices'), icon: <FaChartLine /> },
      { path: '/weather', name: t('navbar.weather'), icon: <FaCloudSun /> },
    ],
    buyer: [
      { path: '/dashboard', name: t('navbar.searchExplore'), icon: <FaStore /> },
      { path: '/buyer/cart', name: t('navbar.cart'), icon: <FaShoppingCart /> },
      { path: '/buyer/chats', name: t('navbar.inbox'), icon: <FaComments /> },
      { path: '/market-prices', name: t('navbar.marketPrices'), icon: <FaChartLine /> },
      { path: '/weather', name: t('navbar.weather'), icon: <FaCloudSun /> },
    ],
  };

  const roleLinks = links[user.role] || [];

  return (
    <div
      className={`h-screen flex flex-col justify-between border-r border-slate-200/50 dark:border-slate-800 bg-white dark:bg-black transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'
        } relative z-40`}
    >
      <div>
        {/* Header Logo section */}
        <div className="flex items-center justify-between p-6">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="flex items-center justify-center p-2 rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950">
              <FaSeedling className="w-6 h-6" />
            </div>
            {!collapsed && (
              <span className="text-xl font-extrabold tracking-wide text-primary-600 font-mono">
                {t('navbar.brand')}
              </span>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="absolute z-10 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-full -right-3 top-7 text-slate-500 border border-slate-200 dark:border-slate-700 hover:bg-primary-50 dark:hover:bg-primary-950 transition-colors"
          >
            {collapsed ? <MdChevronRight /> : <MdChevronLeft />}
          </button>
        </div>

        {/* Language Switcher in sidebar */}
        {!collapsed && (
          <div className="px-4 mb-2 flex justify-end">
            <LanguageSwitcher />
          </div>
        )}

        {/* User Card - Note: User name is NOT translated per requirement #6 */}
        {!collapsed && (
          <div
            onClick={() => {
              if (location.pathname === '/dashboard') {
                const mainContent = document.getElementById('main-content');
                if (mainContent) {
                  mainContent.scrollTo({ top: 0, behavior: 'smooth' });
                }
              } else {
                navigate('/dashboard');
              }
            }}
            className="mx-4 my-2 p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900 transition-all"
          >
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {user.role} Account
            </p>
            <h4 className="font-bold text-slate-700 dark:text-slate-200 truncate">{user.name}</h4>
          </div>
        )}

        {/* Navigation links */}
        <nav className="px-4 py-4 space-y-1">
          {roleLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => {
                  if (isActive) {
                    const mainContent = document.getElementById('main-content');
                    if (mainContent) {
                      mainContent.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }
                }}
                className={`flex items-center space-x-4 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${isActive
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-500/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-primary-600 dark:hover:text-primary-400'
                  }`}
              >
                <span className="text-xl">{link.icon}</span>
                {!collapsed && <span className="truncate">{link.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Tools (Dark Mode, Logout) */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleTheme();
          }}
          className="flex items-center w-full space-x-4 px-4 py-3 text-slate-500 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
        >
          <span className="text-lg">{isDark ? <FaSun className="text-amber-500" /> : <FaMoon />}</span>
          {!collapsed && <span>{isDark ? t('common.lightTheme') : t('common.darkTheme')}</span>}
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center w-full space-x-4 px-4 py-3 text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
        >
          <span className="text-lg">
            <FaSignOutAlt />
          </span>
          {!collapsed && <span>{t('navbar.logout')}</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
