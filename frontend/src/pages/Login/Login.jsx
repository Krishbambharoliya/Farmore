import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import LanguageSwitcher from '../../shared/components/LanguageSwitcher.jsx';
import { FaSeedling, FaEnvelope, FaLock, FaKey } from 'react-icons/fa';

const Login = () => {
  const { t } = useTranslation();
  const { login, verifyOtp, resendOtp, requestForgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Screen states: 'login' | 'verify' | 'forgot' | 'reset'
  const [view, setView] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (location.state?.email) {
      setEmail(location.state.email);
    }
    if (location.state?.password) {
      setPassword(location.state.password);
    }
    if (location.state?.verifiedMessage) {
      setInfo(location.state.verifiedMessage);
    }
  }, [location]);

  const validateLogin = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      errors.email = 'Email Address is required';
    } else if (!emailRegex.test(email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateReset = () => {
    const errors = {};
    const specialSymbolRegex = /[!@#$%^&*(),.?":{}|<>_+\-=\[\]\\/;`'~]/;

    if (!otp.trim()) {
      errors.otp = 'OTP code is required';
    } else if (otp.trim().length !== 6) {
      errors.otp = 'OTP code must be exactly 6 digits';
    }

    if (!newPassword) {
      errors.newPassword = 'New Password is required';
    } else if (newPassword.length < 6) {
      errors.newPassword = 'Password must be at least 6 characters';
    } else if (!specialSymbolRegex.test(newPassword)) {
      errors.newPassword = 'Password must contain at least one special symbol';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!validateLogin()) {
      setError('Please correct the validation errors in the fields below.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        // Redirect based on role — user object is updated via AuthContext after login
        // Navigate to dashboard; DashboardHub handles role routing internally
        navigate('/dashboard');
      } else {
        if (res.needsVerification) {
          setInfo(res.message || 'A verification code has been sent to your registered email address.');
          setView('verify');
        } else {
          setError(res.message);
        }
      }
    } catch (err) {
      setError('An unexpected login error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await verifyOtp(email, otp);
      if (res.success) {
        setInfo(res.message || 'Account verified successfully! Please log in.');
        setView('login');
        setOtp('');
      } else {
        setError(res.message);
      }
    } catch (err) {
      setError('OTP activation failed. Check code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);

    const res = await requestForgotPassword(email);
    if (res.success) {
      setInfo('Password reset verification code sent to your email.');
      setView('reset');
    } else {
      setError(res.message);
    }
    setSubmitting(false);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!validateReset()) {
      setError('Please correct the validation errors in the fields below.');
      return;
    }

    setSubmitting(true);

    const res = await resetPassword(email, otp, newPassword);
    if (res.success) {
      setInfo('Password updated successfully! Please log in.');
      setView('login');
      setPassword('');
      setOtp('');
    } else {
      setError(res.message);
    }
    setSubmitting(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-white dark:bg-black transition-colors duration-300">
      <div className="w-full max-w-md p-8 glass-panel rounded-3xl shadow-premium border border-white/60">

        {/* Brand Banner */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="flex items-center justify-center p-3 mb-3 bg-primary-100 text-primary-600 rounded-2xl dark:bg-primary-950">
            <FaSeedling className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
            FARMORA
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Smart Agriculture Marketplace Portal
          </p>
        </div>

        {error && (
          <div className="p-3 mb-4 text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/20 border border-red-200/50 rounded-xl">
            {error}
          </div>
        )}

        {info && (
          <div className="p-3 mb-4 text-xs font-semibold text-primary-600 bg-primary-50 dark:bg-primary-950/20 border border-primary-200/50 rounded-xl">
            {info}
          </div>
        )}

        {/* View 1: Login Form */}
        {view === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaEnvelope />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' })); }}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300"
                  required
                />
              </div>
              {fieldErrors.email && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setView('forgot')}
                  className="text-xs font-semibold text-primary-600 hover:underline"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaLock />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: '' })); }}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300"
                  required
                />
              </div>
              {fieldErrors.password && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary-500/20 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>

            <div className="text-center mt-6">
              <span className="text-sm text-slate-500">Need an account? </span>
              <Link to="/register" className="text-sm font-bold text-primary-600 hover:underline">
                Create one now
              </Link>
            </div>
          </form>
        )}

        {/* View 2: OTP Verification Form */}
        {view === 'verify' && (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              A verification code has been sent to your registered email address.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                OTP Verification Code
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaKey />
                </span>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300 text-center tracking-widest text-lg font-bold"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary-500/20 active:scale-[0.98]"
            >
              {submitting ? 'Confirming...' : 'Verify Activation Code'}
            </button>

            <button
              type="button"
              onClick={() => setView('login')}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* View 3: Forgot Password Request */}
        {view === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              Provide your email address and we'll dispatch a secure recovery OTP.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Registered Email
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaEnvelope />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-lg"
            >
              {submitting ? 'Processing...' : 'Send Recovery OTP'}
            </button>

            <button
              type="button"
              onClick={() => setView('login')}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all"
            >
              Cancel
            </button>
          </form>
        )}

        {/* View 4: Reset Password Input */}
        {view === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                OTP Verification Code
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaKey />
                </span>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => { setOtp(e.target.value); if (fieldErrors.otp) setFieldErrors(prev => ({ ...prev, otp: '' })); }}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300 text-center font-bold tracking-widest"
                  required
                />
              </div>
              {fieldErrors.otp && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.otp}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                New Password (Min 6 chars)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaLock />
                </span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); if (fieldErrors.newPassword) setFieldErrors(prev => ({ ...prev, newPassword: '' })); }}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300"
                  required
                />
              </div>
              {fieldErrors.newPassword && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.newPassword}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-lg"
            >
              {submitting ? 'Updating...' : 'Save New Password'}
            </button>

            <button
              type="button"
              onClick={() => setView('login')}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all"
            >
              Back to Sign In
            </button>
          </form>
        )}

      </div>

      {/* Demo Access Credentials sticky bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-black/80 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 z-50 py-3 px-4 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="text-xs bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">Demo Access</span>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Use these pre-seeded roles to explore. Click to login automatically!</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setView('login');
                setEmail('admin@farmora.com');
                setPassword('Admin123!');
                setFieldErrors({});
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 border border-rose-100 dark:border-rose-900/50 rounded-xl transition-all cursor-pointer group text-left"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              <div className="text-[11px]">
                <p className="font-bold text-rose-700 dark:text-rose-400">Admin</p>
                <p className="font-mono text-slate-500 dark:text-slate-400">admin@farmora.com · Admin123!</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setView('login');
                setEmail('farmer@farmora.com');
                setPassword('Farmer123!');
                setFieldErrors({});
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-green-50 hover:bg-green-100 dark:bg-green-950/30 dark:hover:bg-green-950/50 border border-green-100 dark:border-green-900/50 rounded-xl transition-all cursor-pointer group text-left"
            >
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <div className="text-[11px]">
                <p className="font-bold text-green-700 dark:text-green-400">Sample Farmer</p>
                <p className="font-mono text-slate-500 dark:text-slate-400">farmer@farmora.com · Farmer123!</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setView('login');
                setEmail('buyer@farmora.com');
                setPassword('Buyer123!');
                setFieldErrors({});
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/50 border border-blue-100 dark:border-blue-900/50 rounded-xl transition-all cursor-pointer group text-left"
            >
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              <div className="text-[11px]">
                <p className="font-bold text-blue-700 dark:text-blue-400">Sample Buyer</p>
                <p className="font-mono text-slate-500 dark:text-slate-400">buyer@farmora.com · Buyer123!</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
