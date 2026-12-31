const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Books & Notes',
        'Electronics & Calculators',
        'Cycles',
        'Hostel Essentials',
        'Mattresses & Furniture',
      ],
      required: true,
    },
    condition: {
      type: String,
      enum: ['Like New', 'Good', 'Used'],
      required: true,
    },
    askingPrice: { type: Number, required: true, min: 0 },
    agreedPrice: { type: Number, default: null },
    reservedFor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    pickupHostel: {
      type: String,
      enum: [
        'Tagore Hostel',
        'Patel Hostel',
        'Tilak Hostel',
        'Tandon Hostel',
        'Malviya Hostel',
        'KNGH',
        'IH',
      ],
      required: true,
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
      },
    ],
    status: {
      type: String,
      enum: ['AVAILABLE', 'RESERVED', 'SOLD'],
      default: 'AVAILABLE',
    },
  },
  { timestamps: true }
);

listingSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Listing', listingSchema);
