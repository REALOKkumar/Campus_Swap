const express = require('express');
const { getOrCreateRoom, getMyRooms, getRoomMessages } = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/room', getOrCreateRoom);
router.get('/my-rooms', getMyRooms);
router.get('/:roomId/messages', getRoomMessages);

module.exports = router;
