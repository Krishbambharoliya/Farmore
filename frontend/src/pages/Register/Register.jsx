import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../shared/context/AuthContext.jsx';
import { FaSeedling, FaUser, FaEnvelope, FaLock, FaPhone, FaMapMarkerAlt, FaBuilding, FaFileAlt, FaCheckCircle, FaKey, FaShieldAlt } from 'react-icons/fa';
import { getStates, getDistricts, getVillages } from '../../shared/data/indiaData.js';

const Register = () => {
  const { register, verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const errorRef = useRef(null);

  const [step, setStep] = useState('register'); // 'register' | 'verify'
  const [role, setRole] = useState('buyer'); // default role
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    state: '',
    district: '',
    village: '',
    pincode: '',
    landSize: '',
    companyName: '',
    gstNo: '',
  });

  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [timer, setTimer] = useState(60);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let interval = null;
    if (step === 'verify' && timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, timer]);

  const handleStateChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      state: value,
      district: '',
      village: '',
    }));
    setFieldErrors(prev => {
      const next = { ...prev };
      delete next.state;
      delete next.district;
      delete next.village;
      return next;
    });
  };

  const handleDistrictChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      district: value,
      village: '',
    }));
    setFieldErrors(prev => {
      const next = { ...prev };
      delete next.district;
      delete next.village;
      return next;
    });
  };

  const showError = (msg) => {
    setError(msg);
    setTimeout(() => {
      errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const validateForm = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[6-9]\d{9}$/;
    const pincodeRegex = /^[1-9]\d{5}$/;
    const specialSymbolRegex = /[!@#$%^&*(),.?":{}|<>_+\-=\[\]\\/;`'~]/;
    const nameLetterRegex = /^[a-zA-Z\s'.-]+$/;
    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;

    if (!formData.name.trim()) {
      errors.name = 'Full Name is required';
    } else if (formData.name.trim().length < 3) {
      errors.name = 'Name must be at least 3 characters long';
    } else if (/\d/.test(formData.name)) {
      errors.name = 'Full Name cannot contain numbers';
    } else if (!nameLetterRegex.test(formData.name.trim())) {
      errors.name = 'Full Name can only contain letters and spaces';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email Address is required';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters long';
    } else if (!specialSymbolRegex.test(formData.password)) {
      errors.password = 'Password must contain at least one special symbol';
    }

    if (!formData.phone.trim()) {
      errors.phone = 'Phone Number is required';
    } else if (/\D/.test(formData.phone.trim())) {
      errors.phone = 'Phone number must contain only digits';
    } else if (!phoneRegex.test(formData.phone.trim())) {
      errors.phone = 'Phone number must be a valid 10-digit mobile number';
    }

    if (!formData.state.trim()) {
      errors.state = 'State is required';
    }

    if (!formData.district.trim()) {
      errors.district = 'District is required';
    }

    if (!formData.village.trim()) {
      errors.village = 'Village / Area is required';
    }

    if (!formData.pincode.trim()) {
      errors.pincode = 'Pincode is required';
    } else if (/\D/.test(formData.pincode.trim())) {
      errors.pincode = 'Pincode must contain only digits';
    } else if (!pincodeRegex.test(formData.pincode.trim())) {
      errors.pincode = 'Pincode must be a valid 6-digit PIN code';
    }

    if (role === 'farmer') {
      if (!formData.landSize) {
        errors.landSize = 'Land holding size is required';
      } else if (isNaN(formData.landSize) || Number(formData.landSize) <= 0) {
        errors.landSize = 'Land size must be a positive number';
      } else if (Number(formData.landSize) > 10000) {
        errors.landSize = 'Land size must be less than 10,000 acres';
      }
    }

    if (role === 'buyer') {
      if (!formData.companyName.trim()) {
        errors.companyName = 'Company name is required';
      } else if (formData.companyName.trim().length < 2) {
        errors.companyName = 'Company name must be at least 2 characters';
      }

      if (!formData.gstNo.trim()) {
        errors.gstNo = 'GSTIN number is required';
      } else if (!gstRegex.test(formData.gstNo.trim())) {
        errors.gstNo = 'GSTIN must be a valid 15-character GST number';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === 'phone') {
      value = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'pincode') {
      value = value.replace(/\D/g, '').slice(0, 6);
    } else if (name === 'gstNo') {
      value = value.toUpperCase().slice(0, 15);
    }

    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: role,
      phone: formData.phone,
      address: {
        state: formData.state,
        district: formData.district,
        village: formData.village,
        pincode: formData.pincode,
      },
      landSize: role === 'farmer' ? Number(formData.landSize) : undefined,
      companyName: role === 'buyer' ? formData.companyName : undefined,
      gstNo: role === 'buyer' ? formData.gstNo : undefined,
    };

    try {
      const res = await register(payload);
      if (res && res.success) {
        setRegisteredEmail(formData.email);
        setInfo(res.message || 'A verification code has been sent to your registered email address.');
        setStep('verify');
        setTimer(60);
      } else {
        const msg = res?.message || 'Registration failed. Please check your details and try again.';
        const lowerMsg = msg.toLowerCase();

        if (lowerMsg.includes('email') || lowerMsg.includes('user already exists') || lowerMsg.includes('exists')) {
          setFieldErrors(prev => ({ ...prev, email: msg }));
        } else if (lowerMsg.includes('phone') || lowerMsg.includes('mobile')) {
          setFieldErrors(prev => ({ ...prev, phone: msg }));
        } else if (lowerMsg.includes('name')) {
          setFieldErrors(prev => ({ ...prev, name: msg }));
        } else if (lowerMsg.includes('password')) {
          setFieldErrors(prev => ({ ...prev, password: msg }));
        } else if (lowerMsg.includes('pincode')) {
          setFieldErrors(prev => ({ ...prev, pincode: msg }));
        } else if (lowerMsg.includes('gst')) {
          setFieldErrors(prev => ({ ...prev, gstNo: msg }));
        } else if (lowerMsg.includes('company')) {
          setFieldErrors(prev => ({ ...prev, companyName: msg }));
        } else if (lowerMsg.includes('land')) {
          setFieldErrors(prev => ({ ...prev, landSize: msg }));
        } else {
          setFieldErrors(prev => ({ ...prev, email: msg }));
        }
      }
    } catch (err) {
      setFieldErrors(prev => ({ ...prev, email: 'Unable to connect to the server. Please try again.' }));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!otpInput || otpInput.length !== 6) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await verifyOtp(registeredEmail, otpInput);
      if (res && res.success) {
        navigate('/login', {
          state: {
            email: registeredEmail,
            verifiedMessage: 'Account verified successfully! Please log in.',
          },
        });
      } else {
        setError(res?.message || 'Invalid OTP. Please try again.');
      }
    } catch (err) {
      setError('Verification request failed. Please check OTP code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (timer > 0 || resending) return;
    setError('');
    setInfo('');
    setResending(true);

    try {
      const res = await resendOtp(registeredEmail);
      if (res && res.success) {
        setInfo(res.message || 'A new verification code has been sent to your registered email address.');
        setTimer(60);
      } else {
        setError(res?.message || 'Failed to resend OTP code. Please try again.');
      }
    } catch (err) {
      setError('Failed to resend OTP code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-white dark:bg-black transition-colors duration-300">
      <div className="w-full max-w-lg p-8 glass-panel rounded-3xl shadow-premium border border-white/60">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="flex items-center justify-center p-3 mb-2 bg-primary-100 text-primary-600 rounded-2xl dark:bg-primary-950">
            <FaSeedling className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
            {step === 'verify' ? 'Verify Account OTP' : 'Join Farmora'}
          </h2>
          <p className="text-sm text-slate-500">
            {step === 'verify' ? `Enter verification OTP sent for ${registeredEmail}` : 'Create your smart marketplace account'}
          </p>
        </div>

        {step === 'register' && (
          /* Role Toggle Selector */
          <div className="grid grid-cols-2 gap-3 mb-6 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200/50 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setRole('buyer')}
              className={`py-2 rounded-xl text-sm font-bold transition-all ${
                role === 'buyer'
                  ? 'bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400 shadow-md'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              I am a Buyer
            </button>
            <button
              type="button"
              onClick={() => setRole('farmer')}
              className={`py-2 rounded-xl text-sm font-bold transition-all ${
                role === 'farmer'
                  ? 'bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400 shadow-md'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              I am a Farmer
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 mb-4 text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/20 border border-red-200/50 rounded-xl">
            {error}
          </div>
        )}

        {info && (
          <div className="flex items-start gap-2 p-4 mb-4 text-sm font-medium text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 rounded-xl" role="status">
            <FaCheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-500" />
            <div>
              <p className="font-bold text-emerald-700 dark:text-emerald-400">Notification</p>
              <p className="text-xs text-emerald-600 dark:text-emerald-300 mt-0.5">{info}</p>
            </div>
          </div>
        )}

        {/* STEP 1: Registration Form */}
        {step === 'register' && (
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            {/* Credentials Section */}
          <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Account Credentials</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaUser className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter name"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                  required
                />
                {fieldErrors.name && (
                  <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.name}</p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaEnvelope className="w-3.5 h-3.5" />
                </span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@mail.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                  required
                />
                {fieldErrors.email && (
                  <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.email}</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaLock className="w-3.5 h-3.5" />
                </span>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Min 6 chars"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                  required
                />
                {fieldErrors.password && (
                  <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.password}</p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Phone Number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaPhone className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder=""
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                  required
                />
                {fieldErrors.phone && (
                  <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.phone}</p>
                )}
              </div>
            </div>
          </div>

          {/* Location details */}
          <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider pt-2">Address & Sourcing Location</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">State</label>
              <select
                name="state"
                value={formData.state}
                onChange={handleStateChange}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                required
              >
                <option value="">Select State</option>
                {getStates().map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              {fieldErrors.state && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.state}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">District</label>
              <select
                name="district"
                value={formData.district}
                onChange={handleDistrictChange}
                disabled={!formData.state}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm disabled:opacity-50"
                required
              >
                <option value="">Select District</option>
                {getDistricts(formData.state).map(dt => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>
              {fieldErrors.district && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.district}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Village</label>
              <select
                name="village"
                value={formData.village}
                onChange={handleChange}
                disabled={!formData.district}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm disabled:opacity-50"
                required
              >
                <option value="">Select Village / Taluka</option>
                {getVillages(formData.state, formData.district).map(vl => (
                  <option key={vl} value={vl}>{vl}</option>
                ))}
              </select>
              {fieldErrors.village && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.village}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Pincode</label>
              <input
                type="text"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                placeholder="6-digit PIN code"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                required
              />
              {fieldErrors.pincode && (
                <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.pincode}</p>
              )}
            </div>
          </div>

          {/* Conditional Input Profiles */}
          {role === 'farmer' && (
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Farmer Land Credentials</h4>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Land Holding Size (Acres)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <FaMapMarkerAlt className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="number"
                    name="landSize"
                    value={formData.landSize}
                    onChange={handleChange}
                    placeholder="e.g. 5"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    required={role === 'farmer'}
                  />
                  {fieldErrors.landSize && (
                    <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.landSize}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {role === 'buyer' && (
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Buyer Business Credentials</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Company/Wholesale Name</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <FaBuilding className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="text"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      placeholder="Agro Exports Ltd"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                      required={role === 'buyer'}
                    />
                    {fieldErrors.companyName && (
                      <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.companyName}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">GSTIN Number (GST No)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <FaFileAlt className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="text"
                      name="gstNo"
                      value={formData.gstNo}
                      onChange={handleChange}
                      placeholder="27AAAAA1111A1Z1"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                      required={role === 'buyer'}
                    />
                    {fieldErrors.gstNo && (
                      <p className="text-red-500 text-[11px] font-bold mt-1">{fieldErrors.gstNo}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 mt-4 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50"
          >
            {submitting ? 'Registering Account...' : 'Register Profile'}
          </button>

          <div className="text-center mt-4">
            <span className="text-sm text-slate-500">Already registered? </span>
            <Link to="/login" className="text-sm font-bold text-primary-600 hover:underline">
              Log In
            </Link>
          </div>
        </form>
        )}

        {/* STEP 2: OTP Verification View */}
        {step === 'verify' && (
          <form onSubmit={handleOtpVerify} className="space-y-4">
            <div className="p-4 bg-primary-50 dark:bg-primary-950/20 border border-primary-200/60 dark:border-primary-900/50 rounded-2xl text-center mb-4">
              <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">
                A verification code has been sent to your registered email address:
              </p>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1 font-mono">
                {registeredEmail}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Verification OTP Code
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FaKey />
                </span>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-slate-700 dark:text-slate-300 text-center tracking-widest text-xl font-extrabold"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || otpInput.length !== 6}
              className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50 active:scale-[0.98]"
            >
              {submitting ? 'Verifying...' : 'Verify OTP'}
            </button>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={timer > 0 || resending}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all text-sm disabled:opacity-50 cursor-pointer"
            >
              {resending
                ? 'Sending OTP...'
                : timer > 0
                ? `Resend OTP in ${timer}s`
                : 'Resend OTP'}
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
              onClick={() => navigate('/login', { state: { email: 'admin@farmora.com', password: 'Admin123!' } })}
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
              onClick={() => navigate('/login', { state: { email: 'farmer@farmora.com', password: 'Farmer123!' } })}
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
              onClick={() => navigate('/login', { state: { email: 'buyer@farmora.com', password: 'Buyer123!' } })}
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

export default Register;
