const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('../utils/ApiError');
const { asyncHandler } = require('../utils/asyncHandler');

const COOKIE_NAME = 'campus_token';

function sendAuthCookie(res, userId) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  const isProd = process.env.NODE_ENV === 'production';

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
}

const register = asyncHandler(async (req, res) => {
  const { name, email, rollNumber, password, hostelBlock } = req.body;

  if (!name || !email || !rollNumber || !password || !hostelBlock) {
    throw new ApiError(400, 'Name, email, rollNumber, password, and hostelBlock are required.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedRoll = String(rollNumber).trim().toUpperCase();

  if (!/^[a-zA-Z0-9._%+-]+@mnnit\.ac\.in$/.test(normalizedEmail)) {
    throw new ApiError(400, 'Registration requires a valid @mnnit.ac.in email address.');
  }

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { rollNumber: normalizedRoll }],
  });
  if (existing) {
    throw new ApiError(409, 'An account with this email or roll number already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    rollNumber: normalizedRoll,
    passwordHash,
    hostelBlock,
    isVerified: true, // Flip to false when adding email OTP verification
  });

  const token = sendAuthCookie(res, user._id);

  res.status(201).json({
    ok: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      rollNumber: user.rollNumber,
      hostelBlock: user.hostelBlock,
      role: user.role,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = sendAuthCookie(res, user._id);

  res.status(200).json({
    ok: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      rollNumber: user.rollNumber,
      hostelBlock: user.hostelBlock,
      role: user.role,
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
  });
  res.status(200).json({ ok: true, message: 'Logged out.' });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ ok: true, user: req.user });
});

module.exports = { register, login, logout, getMe };
