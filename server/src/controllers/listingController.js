const Listing = require('../models/Listing');
const { uploadBufferToCloudinary, cloudinary } = require('../config/cloudinary');
const { ApiError } = require('../utils/ApiError');
const { asyncHandler } = require('../utils/asyncHandler');

const createListing = asyncHandler(async (req, res) => {
  const { title, description, category, condition, askingPrice, pickupHostel } = req.body;

  if (!title || !description || !category || !condition || !askingPrice) {
    throw new ApiError(400, 'Title, description, category, condition, and askingPrice are required.');
  }

  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'Upload at least 1 product image.');
  }

  const uploadedImages = await Promise.all(
    req.files.map((file) => uploadBufferToCloudinary(file.buffer))
  );

  const listing = await Listing.create({
    seller: req.user._id,
    title,
    description,
    category,
    condition,
    askingPrice: Number(askingPrice),
    pickupHostel: pickupHostel || req.user.hostelBlock,
    images: uploadedImages,
  });

  res.status(201).json({ ok: true, listing });
});

const getListings = asyncHandler(async (req, res) => {
  const { category, condition, hostel, search, status = 'AVAILABLE' } = req.query;
  const filter = {};

  if (status !== 'ALL') filter.status = status;
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (hostel) filter.pickupHostel = hostel;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const listings = await Listing.find(filter)
    .populate('seller', 'name rollNumber hostelBlock')
    .sort({ createdAt: -1 });

  res.status(200).json({ ok: true, count: listings.length, listings });
});

const getListingById = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id).populate(
    'seller',
    'name rollNumber hostelBlock email'
  );
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }
  res.status(200).json({ ok: true, listing });
});

const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }
  if (listing.seller.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own listings.');
  }
  if (listing.status !== 'AVAILABLE') {
    throw new ApiError(400, 'Cannot delete a reserved or sold listing.');
  }

  await Promise.all(
    listing.images.map((img) => cloudinary.uploader.destroy(img.publicId))
  );
  await listing.deleteOne();

  res.status(200).json({ ok: true, message: 'Listing deleted.' });
});

module.exports = { createListing, getListings, getListingById, deleteListing };
