const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: [/^[a-zA-Z0-9._%+-]+@mnnit\.ac\.in$/, 'Use a valid @mnnit.ac.in email'],
    },
    rollNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    passwordHash: { type: String, required: true },
    hostelBlock: {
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
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
