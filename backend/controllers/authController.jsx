import jwt from 'jsonwebtoken';
import User from '../models/User.jsx';
import { sendNotification } from '../utils/notifier.jsx';

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretfarmorakey123_2026_fsd', {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

// @desc    Register a new user (Farmer or Buyer)
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, phone, address, landSize, companyName, gstNo } = req.body;

    // Disallow admin registration via public endpoint
    if (role === 'admin' || (role !== 'farmer' && role !== 'buyer')) {
      return res.status(400).json({ success: false, message: 'Admin registration is not allowed. Only Farmers and Buyers can register.' });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Validation checks
    if (!name || name.trim().length < 3) {
      return res.status(400).json({ success: false, message: 'Name must be at least 3 characters long' });
    }
    if (/\d/.test(name)) {
      return res.status(400).json({ success: false, message: 'Full Name cannot contain numbers' });
    }
    if (!/^[a-zA-Z\s'.-]+$/.test(name.trim())) {
      return res.status(400).json({ success: false, message: 'Full Name can only contain letters and spaces' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please add a valid email' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }
    // Password must contain one special symbol
    const specialSymbolRegex = /[!@#$%^&*(),.?":{}|<>_+\-=\[\]\\/;`'~]/;
    if (!specialSymbolRegex.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one special symbol' });
    }
    if (!phone || !/^[6-9]\d{9}$/.test(phone.trim())) {
      return res.status(400).json({ success: false, message: 'Phone number must be a valid 10-digit mobile number' });
    }
    if (!address || !address.state || !address.district || !address.village || !address.pincode) {
      return res.status(400).json({ success: false, message: 'All address fields (state, district, village, pincode) are required' });
    }
    if (!/^[1-9]\d{5}$/.test(address.pincode.trim())) {
      return res.status(400).json({ success: false, message: 'Pincode must be a valid 6-digit PIN code' });
    }
    if (role === 'farmer') {
      if (landSize === undefined || isNaN(landSize) || Number(landSize) <= 0) {
        return res.status(400).json({ success: false, message: 'Land size must be a positive number' });
      }
      if (Number(landSize) > 10000) {
        return res.status(400).json({ success: false, message: 'Land size must be less than 10,000 acres' });
      }
    }
    if (role === 'buyer') {
      if (!companyName || !companyName.trim()) {
        return res.status(400).json({ success: false, message: 'Company name is required for buyers' });
      }
      const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;
      if (!gstNo || !gstNo.trim() || !gstRegex.test(gstNo.trim())) {
        return res.status(400).json({ success: false, message: 'GSTIN number must be a valid 15-character GST number' });
      }
    }

    // Set verification: requires OTP verification for all newly registered accounts
    const userRole = role || 'buyer';
    const isVerified = false;

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
      phone,
      address,
      landSize: userRole === 'farmer' ? landSize : undefined,
      companyName: userRole === 'buyer' ? companyName : undefined,
      gstNo: userRole === 'buyer' ? gstNo : undefined,
      isVerified,
      otp: otpCode,
      otpExpires,
    });

    if (user) {
      // Send welcome / OTP alert
      await sendNotification({
        email: user.email,
        phone: user.phone,
        subject: 'Farmora Verification OTP Code',
        message: `Welcome to Farmora, ${user.name}! Your account registration verification OTP is ${otpCode}. It is valid for 10 minutes.`,
      });

      res.status(201).json({
        success: true,
        message: 'A verification code has been sent to your registered email address.',
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        },
      });
    } else {
      res.status(400).json({ success: false, message: 'Invalid user data provided' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify OTP code for User Activation
// @route   POST /api/auth/verify-otp
// @access  Public
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP code are required' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Account is already verified. Please log in.' });
    }

    if (!user.otp || !user.otpExpires || new Date() > user.otpExpires) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new OTP.' });
    }

    if (user.otp !== otp.toString().trim()) {
      return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
    }

    // Clear OTP fields, mark verified
    user.otp = null;
    user.otpExpires = null;
    user.isVerified = true; 
    await user.save();

    await sendNotification({
      email: user.email,
      phone: user.phone,
      subject: 'Account Activated',
      message: `Your Farmora credentials are verified! You can now log into your specialized dashboard.`,
    });

    res.status(200).json({
      success: true,
      message: 'Account verified successfully! Please log in.',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Resend OTP verification code
// @route   POST /api/auth/resend-otp
// @access  Public
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found with this email' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Account is already verified.' });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
    user.otp = otpCode;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    await sendNotification({
      email: user.email,
      phone: user.phone,
      subject: 'New Verification OTP Code',
      message: `Your new Farmora verification OTP is ${otpCode}. It is valid for 10 minutes.`,
    });

    res.status(200).json({
      success: true,
      message: 'A new verification code has been sent to your registered email address.',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if verified
    if (!user.isVerified) {
      let otpCode = user.otp;
      if (!otpCode || !user.otpExpires || new Date() > user.otpExpires) {
        otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        user.otp = otpCode;
        user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();
        await sendNotification({
          email: user.email,
          phone: user.phone,
          subject: 'Farmora Verification OTP Code',
          message: `Your account verification OTP code is ${otpCode}. It is valid for 10 minutes.`,
        });
      }

      return res.status(403).json({
        success: false,
        message: 'Your account is not verified. A verification code has been sent to your registered email address.',
        needsVerification: true,
      });
    }

    res.status(200).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        address: user.address,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Request forgot password OTP
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found with that email' });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.otp = otpCode;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendNotification({
      email: user.email,
      phone: user.phone,
      subject: 'Password Reset OTP Code',
      message: `You requested a password reset. Your OTP verification code is ${otpCode}. It is valid for 10 mins.`,
    });

    res.status(200).json({ success: true, message: 'Reset OTP code dispatched to email/phone' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset password using OTP code
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.otp || user.otp !== otp || new Date() > user.otpExpires) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP code' });
    }

    // Set new password
    user.password = newPassword;
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
