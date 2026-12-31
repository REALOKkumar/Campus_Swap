const express = require('express');
const {
  createListing,
  getListings,
  getListingById,
  deleteListing,
} = require('../controllers/listingController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', getListings);
router.get('/:id', getListingById);
router.post('/', protect, upload.array('images', 4), createListing);
router.delete('/:id', protect, deleteListing);

module.exports = router;
