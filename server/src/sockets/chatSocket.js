const cookie = require('cookie');
const jwt = require('jsonwebtoken');
const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');
const Listing = require('../models/Listing');

function registerChatSocket(io) {
  io.use((socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie || '';
      const parsed = cookie.parseCookie(rawCookie);
      const token = parsed.campus_token || socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid socket session'));
    }
  });

  io.on('connection', (socket) => {
    // 1. Join a negotiation room after verifying membership
    socket.on('join_room', async ({ roomId }) => {
      const room = await ChatRoom.findById(roomId);
      if (!room) return;
      if (room.buyer.toString() !== socket.userId && room.seller.toString() !== socket.userId) {
        return socket.emit('socket_error', { message: 'Access denied to chat room.' });
      }
      socket.join(roomId);
    });

    socket.on('leave_room', ({ roomId } = {}) => {
      if (roomId) socket.leave(roomId);
    });

    // 2. Send plain text or custom price offer (e.g., ₹500 on a ₹600 calculator)
    socket.on('send_message', async ({ roomId, type = 'TEXT', text, offerAmount }) => {
      const room = await ChatRoom.findById(roomId);
      if (!room) return;

      const isParticipant =
        room.buyer.toString() === socket.userId || room.seller.toString() === socket.userId;
      if (!isParticipant) return;

      if (type === 'OFFER') {
        if (room.buyer.toString() !== socket.userId) {
          return socket.emit('socket_error', { message: 'Only the buyer can send price offers.' });
        }
        if (!offerAmount || Number(offerAmount) <= 0) {
          return socket.emit('socket_error', { message: 'Enter a valid offer amount.' });
        }
      }

      const msg = await Message.create({
        roomId,
        sender: socket.userId,
        type,
        text: type === 'OFFER' ? `Offered ₹${offerAmount}` : text,
        offerAmount: type === 'OFFER' ? Number(offerAmount) : undefined,
      });

      room.lastMessage = msg.text;
      await room.save();

      const populated = await msg.populate('sender', 'name rollNumber');
      io.to(roomId).emit('receive_message', populated);
    });

    // 3. Seller clicks "Accept Offer" — atomically locks listing to RESERVED
    socket.on('accept_offer', async ({ messageId }) => {
      const offerMsg = await Message.findById(messageId);
      if (!offerMsg || offerMsg.type !== 'OFFER' || offerMsg.offerStatus !== 'PENDING') {
        return socket.emit('socket_error', { message: 'Offer is no longer pending.' });
      }

      const room = await ChatRoom.findById(offerMsg.roomId);
      if (!room || room.seller.toString() !== socket.userId) {
        return socket.emit('socket_error', { message: 'Only the seller can accept this offer.' });
      }

      const listing = await Listing.findOneAndUpdate(
        { _id: room.listing, seller: socket.userId, status: 'AVAILABLE' },
        {
          status: 'RESERVED',
          agreedPrice: offerMsg.offerAmount,
          reservedFor: room.buyer,
        },
        { new: true }
      );

      if (!listing) {
        return socket.emit('socket_error', { message: 'Listing is already reserved or sold.' });
      }

      offerMsg.offerStatus = 'ACCEPTED';
      await offerMsg.save();

      const systemMsg = await Message.create({
        roomId: room._id,
        sender: socket.userId,
        type: 'SYSTEM',
        text: `Offer of ₹${offerMsg.offerAmount} accepted. Item reserved for checkout.`,
      });

      room.lastMessage = systemMsg.text;
      await room.save();

      io.to(room._id.toString()).emit('offer_accepted', {
        messageId: offerMsg._id,
        agreedPrice: offerMsg.offerAmount,
        listingId: listing._id,
        systemMessage: systemMsg,
      });
    });
  });
}

module.exports = { registerChatSocket };
