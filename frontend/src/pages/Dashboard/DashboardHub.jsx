import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import Sidebar from '../../shared/components/Sidebar.jsx';
import AdminDashboard from '../AdminDashboard/AdminDashboard.jsx';
import FarmerDashboard from '../FarmerDashboard/FarmerDashboard.jsx';
import BuyerDashboard from '../BuyerDashboard/BuyerDashboard.jsx';

const DashboardHub = () => {
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;

    if (path === '/dashboard') {
      mainContent.scrollTop = 0;
    } else if (path.startsWith('/admin/')) {
      setTimeout(() => {
        const adminTabs = document.getElementById('admin-tabs');
        if (adminTabs) {
          adminTabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else if (path.startsWith('/farmer/')) {
      if (path !== '/farmer/upload-crop') {
        setTimeout(() => {
          const farmerTabs = document.getElementById('farmer-tabs');
          if (farmerTabs) {
            farmerTabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      } else {
        mainContent.scrollTop = 0;
      }
    } else if (path.startsWith('/buyer/')) {
      setTimeout(() => {
        const buyerTabs = document.getElementById('buyer-tabs');
        if (buyerTabs) {
          buyerTabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  }, [location.pathname]);

  const renderDashboard = () => {
    switch (user?.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'farmer':
        return <FarmerDashboard />;
      case 'buyer':
        return <BuyerDashboard />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <h2 className="text-xl font-bold">Session configuration loading...</h2>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-black transition-colors duration-300">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 overflow-y-auto p-8 lg:p-10 relative">
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-300">
          {renderDashboard()}
        </div>
      </main>
    </div>
  );
};

export default DashboardHub;
