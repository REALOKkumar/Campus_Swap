const mongoose = require('mongoose');

const chatRoomSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lastMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

chatRoomSchema.index({ listing: 1, buyer: 1 }, { unique: true });

module.exports = mongoose.model('ChatRoom', chatRoomSchema);
