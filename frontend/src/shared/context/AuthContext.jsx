import React, { createContext, useState, useEffect, useContext } from 'react';
import apiClient from '../api/apiClient.jsx';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('farmora_token') || null);
  const [loading, setLoading] = useState(true);

  // Sync state on load
  useEffect(() => {
    const savedUser = localStorage.getItem('farmora_user');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, [token]);

  // Login handler
  const login = async (email, password) => {
    try {
      setLoading(true);
      const res = await apiClient.post('/auth/login', { email, password });
      
      if (res.data.success) {
        localStorage.setItem('farmora_token', res.data.token);
        localStorage.setItem('farmora_user', JSON.stringify(res.data.user));
        setToken(res.data.token);
        setUser(res.data.user);
        return { success: true };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please check credentials.',
        needsVerification: error.response?.data?.needsVerification || false,
      };
    } finally {
      setLoading(false);
    }
  };

  // Register handler
  const register = async (userData) => {
    try {
      setLoading(true);
      const res = await apiClient.post('/auth/register', userData);
      if (res.data.success) {
        return { success: true, message: res.data.message };
      } else {
        return {
          success: false,
          message: res.data.message || 'Registration failed. Please check your details and try again.',
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed. Please check your details and try again.',
      };
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP handler
  const verifyOtp = async (email, otp) => {
    try {
      setLoading(true);
      const res = await apiClient.post('/auth/verify-otp', { email, otp });
      if (res.data.success) {
        return { success: true, message: res.data.message };
      } else {
        return {
          success: false,
          message: res.data.message || 'Verification failed. Invalid OTP.',
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Verification failed. Invalid OTP.',
      };
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP handler
  const resendOtp = async (email) => {
    try {
      setLoading(true);
      const res = await apiClient.post('/auth/resend-otp', { email });
      return {
        success: res.data.success,
        message: res.data.message || 'A new verification code has been sent to your email.',
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Resend OTP request failed.',
      };
    } finally {
      setLoading(false);
    }
  };

  // Forgot password
  const requestForgotPassword = async (email) => {
    try {
      const res = await apiClient.post('/auth/forgot-password', { email });
      return { success: res.data.success, message: res.data.message };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Reset code request failed.',
      };
    }
  };

  // Reset password
  const resetPassword = async (email, otp, newPassword) => {
    try {
      const res = await apiClient.post('/auth/reset-password', { email, otp, newPassword });
      return { success: res.data.success, message: res.data.message };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Password reset failed.',
      };
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('farmora_token');
    localStorage.removeItem('farmora_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        verifyOtp,
        resendOtp,
        logout,
        requestForgotPassword,
        resetPassword,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
