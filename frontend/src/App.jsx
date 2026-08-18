import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './shared/context/ThemeContext.jsx';
import { AuthProvider } from './shared/context/AuthContext.jsx';
import ProtectedLocalRoute from './shared/components/ProtectedLocalRoute.jsx';

// Pages
import Login from './pages/Login/Login.jsx';
import Register from './pages/Register/Register.jsx';
import DashboardHub from './pages/Dashboard/DashboardHub.jsx';
import MarketPrices from './pages/MarketPrices/MarketPrices.jsx';
import Weather from './pages/Weather/Weather.jsx';
import ProductDetailsPage from './pages/ProductDetails/ProductDetailsPage.jsx';
import AdminPayments from './pages/AdminDashboard/AdminPayments.jsx';
import FarmerWallet from './pages/FarmerDashboard/FarmerWallet.jsx';

import './index.css';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes - All Roles */}
          <Route
            path="/dashboard"
            element={
              <ProtectedLocalRoute>
                <DashboardHub />
              </ProtectedLocalRoute>
            }
          />
          <Route
            path="/product/:productId"
            element={
              <ProtectedLocalRoute>
                <ProductDetailsPage />
              </ProtectedLocalRoute>
            }
          />
          <Route
            path="/market-prices"
            element={
              <ProtectedLocalRoute>
                <MarketPrices />
              </ProtectedLocalRoute>
            }
          />
          <Route
            path="/weather"
            element={
              <ProtectedLocalRoute>
                <Weather />
              </ProtectedLocalRoute>
            }
          />

          {/* Admin Payments Route */}
          <Route
            path="/admin/payments"
            element={
              <ProtectedLocalRoute allowedRoles={['admin']}>
                <AdminPayments />
              </ProtectedLocalRoute>
            }
          />

          {/* Farmer Wallet Route */}
          <Route
            path="/farmer/wallet"
            element={
              <ProtectedLocalRoute allowedRoles={['farmer', 'admin']}>
                <FarmerWallet />
              </ProtectedLocalRoute>
            }
          />

          {/* Farmer-specific routes (nested in DashboardHub context) */}
          <Route
            path="/farmer/*"
            element={
              <ProtectedLocalRoute allowedRoles={['farmer']}>
                <DashboardHub />
              </ProtectedLocalRoute>
            }
          />

          {/* Buyer-specific routes */}
          <Route
            path="/buyer/*"
            element={
              <ProtectedLocalRoute allowedRoles={['buyer']}>
                <DashboardHub />
              </ProtectedLocalRoute>
            }
          />

          {/* Admin-specific routes */}
          <Route
            path="/admin/*"
            element={
              <ProtectedLocalRoute allowedRoles={['admin']}>
                <DashboardHub />
              </ProtectedLocalRoute>
            }
          />

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </ThemeProvider>
  );
}

export default App;
