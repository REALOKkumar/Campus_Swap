const express = require('express');
const {
  createOrder,
  verifyPayment,
  verifyHandoverOtp,
  getMyOrders,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/create', createOrder);
router.post('/verify-payment', verifyPayment);
router.post('/verify-otp', verifyHandoverOtp);
router.get('/my-orders', getMyOrders);

module.exports = router;
