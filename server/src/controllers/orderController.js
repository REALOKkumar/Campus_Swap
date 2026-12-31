const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Listing = require('../models/Listing');
const { razorpay } = require('../config/razorpay');
const { generatePickupOtp, verifyPickupOtp } = require('../services/otpService');
const { ApiError } = require('../utils/ApiError');
const { asyncHandler } = require('../utils/asyncHandler');

// POST /api/orders/create
const createOrder = asyncHandler(async (req, res) => {
  const { listingId, pickupLocation } = req.body || {};
  if (!listingId) throw new ApiError(400, 'listingId is required.');

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, 'Listing not found.');

  if (listing.seller.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot buy your own listing.');
  }

  if (listing.status === 'SOLD') {
    throw new ApiError(400, 'This item has already been sold.');
  }

  if (
    listing.status === 'RESERVED' &&
    listing.reservedFor &&
    listing.reservedFor.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(409, 'This item is currently reserved for another student.');
  }

  const finalAmount =
    listing.status === 'RESERVED' && listing.agreedPrice
      ? listing.agreedPrice
      : listing.askingPrice;

  const rpOrder = await razorpay.orders.create({
    amount: Math.round(finalAmount * 100), // Razorpay expects paise
    currency: 'INR',
    receipt: `rcpt_${listing._id.toString().slice(-8)}_${Date.now()}`,
  });

  const order = await Order.create({
    listing: listing._id,
    buyer: req.user._id,
    seller: listing.seller,
    finalAmount,
    razorpayOrderId: rpOrder.id,
    pickupLocation: pickupLocation || `${listing.pickupHostel} Main Gate`,
  });

  res.status(201).json({
    ok: true,
    order,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrder: rpOrder,
  });
});

// POST /api/orders/verify-payment
const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Missing Razorpay payment verification fields.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    throw new ApiError(400, 'Invalid Razorpay signature. Payment verification failed.');
  }

  const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
  if (!order) throw new ApiError(404, 'Order not found.');

  if (order.buyer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to verify this order.');
  }

  // Idempotency guard: avoid regenerating OTP if already verified
  if (order.escrowStatus === 'ESCROW_HELD' || order.escrowStatus === 'COMPLETED') {
    return res.status(200).json({ ok: true, order });
  }

  const { plainOtp, otpHash } = await generatePickupOtp();

  order.razorpayPaymentId = razorpay_payment_id;
  order.escrowStatus = 'ESCROW_HELD';
  order.pickupOtpPlain = plainOtp;
  order.pickupOtpHash = otpHash;
  await order.save();

  await Listing.findByIdAndUpdate(order.listing, {
    status: 'RESERVED',
    reservedFor: order.buyer,
    agreedPrice: order.finalAmount,
  });

  res.status(200).json({
    ok: true,
    message: 'Payment held in escrow. Share Pickup OTP only at item handover.',
    pickupOtp: plainOtp,
    order,
  });
});

// POST /api/orders/verify-otp (Seller submits 4-digit OTP at handover)
const verifyHandoverOtp = asyncHandler(async (req, res) => {
  const { orderId, otp } = req.body || {};
  if (!orderId || !otp) {
    throw new ApiError(400, 'orderId and 4-digit otp are required.');
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const order = await Order.findOne({
      _id: orderId,
      seller: req.user._id,
      escrowStatus: 'ESCROW_HELD',
    }).session(session);

    if (!order) {
      throw new ApiError(404, 'Active escrow order not found for this seller.');
    }

    const isMatch = await verifyPickupOtp(otp, order.pickupOtpHash);
    if (!isMatch) {
      throw new ApiError(400, 'Invalid Pickup OTP.');
    }

    order.escrowStatus = 'COMPLETED';
    order.completedAt = new Date();
    order.pickupOtpPlain = null; // Clear plaintext OTP once used
    await order.save({ session });

    await Listing.findByIdAndUpdate(order.listing, { status: 'SOLD' }, { session });

    await session.commitTransaction();
    res.status(200).json({
      ok: true,
      message: 'Handover verified! Escrow funds released to seller.',
      order,
    });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// GET /api/orders/my-orders
const getMyOrders = asyncHandler(async (req, res) => {
  const purchases = await Order.find({ buyer: req.user._id })
    .populate('listing', 'title images pickupHostel condition')
    .populate('seller', 'name rollNumber hostelBlock')
    .sort({ createdAt: -1 });

  const sales = await Order.find({ seller: req.user._id })
    .select('-pickupOtpPlain -pickupOtpHash')
    .populate('listing', 'title images pickupHostel condition')
    .populate('buyer', 'name rollNumber hostelBlock')
    .sort({ createdAt: -1 });

  res.status(200).json({ ok: true, purchases, sales });
});

module.exports = { createOrder, verifyPayment, verifyHandoverOtp, getMyOrders };
