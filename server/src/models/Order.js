const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    finalAmount: { type: Number, required: true, min: 1 },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, default: null },
    pickupOtpHash: { type: String, default: null },
    pickupOtpPlain: { type: String, default: null }, // Returned only to buyer in my-orders
    pickupLocation: { type: String, required: true },
    escrowStatus: {
      type: String,
      enum: ['PENDING_PAYMENT', 'ESCROW_HELD', 'COMPLETED', 'REFUNDED'],
      default: 'PENDING_PAYMENT',
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
