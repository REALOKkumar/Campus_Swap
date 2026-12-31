const crypto = require('crypto');
const bcrypt = require('bcryptjs');

async function generatePickupOtp() {
  const plainOtp = String(crypto.randomInt(1000, 10000)); // 1000 to 9999
  const otpHash = await bcrypt.hash(plainOtp, 10);
  return { plainOtp, otpHash };
}

async function verifyPickupOtp(plainOtp, otpHash) {
  return bcrypt.compare(String(plainOtp).trim(), otpHash);
}

module.exports = { generatePickupOtp, verifyPickupOtp };
