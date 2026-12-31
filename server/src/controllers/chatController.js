const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');
const Listing = require('../models/Listing');
const { ApiError } = require('../utils/ApiError');
const { asyncHandler } = require('../utils/asyncHandler');

// POST /api/chats/room — Buyer opens or resumes chat for a listing
const getOrCreateRoom = asyncHandler(async (req, res) => {
  const { listingId } = req.body;
  if (!listingId) throw new ApiError(400, 'listingId is required.');

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, 'Listing not found.');

  if (listing.seller.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot start a buyer chat on your own listing.');
  }

  let room = await ChatRoom.findOne({ listing: listingId, buyer: req.user._id })
    .populate('listing', 'title askingPrice agreedPrice status images pickupHostel')
    .populate('buyer', 'name rollNumber hostelBlock')
    .populate('seller', 'name rollNumber hostelBlock');

  if (!room) {
    room = await ChatRoom.create({
      listing: listing._id,
      buyer: req.user._id,
      seller: listing.seller,
    });
    room = await room.populate([
      { path: 'listing', select: 'title askingPrice agreedPrice status images pickupHostel' },
      { path: 'buyer', select: 'name rollNumber hostelBlock' },
      { path: 'seller', select: 'name rollNumber hostelBlock' },
    ]);
  }

  res.status(200).json({ ok: true, room });
});

// GET /api/chats/my-rooms — Inbox for both buyer and seller threads
const getMyRooms = asyncHandler(async (req, res) => {
  const rooms = await ChatRoom.find({
    $or: [{ buyer: req.user._id }, { seller: req.user._id }],
  })
    .populate('listing', 'title askingPrice agreedPrice status images pickupHostel')
    .populate('buyer', 'name rollNumber hostelBlock')
    .populate('seller', 'name rollNumber hostelBlock')
    .sort({ updatedAt: -1 });

  res.status(200).json({ ok: true, rooms });
});

// GET /api/chats/:roomId/messages — Load message history for one room
const getRoomMessages = asyncHandler(async (req, res) => {
  const room = await ChatRoom.findById(req.params.roomId);
  if (!room) throw new ApiError(404, 'Chat room not found.');

  const uid = req.user._id.toString();
  if (room.buyer.toString() !== uid && room.seller.toString() !== uid) {
    throw new ApiError(403, 'Not authorized to view this chat.');
  }

  const messages = await Message.find({ roomId: room._id })
    .populate('sender', 'name rollNumber')
    .sort({ createdAt: 1 });

  res.status(200).json({ ok: true, messages });
});

module.exports = { getOrCreateRoom, getMyRooms, getRoomMessages };
