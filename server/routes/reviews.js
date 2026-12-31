const express = require('express');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

async function recalcProviderRating(providerId) {
  const agg = await Review.aggregate([
    { $match: { provider: providerId, hidden: false } },
    { $group: { _id: '$provider', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const ratingAvg = agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0;
  const ratingCount = agg[0] ? agg[0].count : 0;
  await User.findByIdAndUpdate(providerId, { ratingAvg, ratingCount });
}

// GET /api/reviews (public visible or all for admin)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.providerId) filter.provider = req.query.providerId;
    if (req.query.includeHidden !== 'true') filter.hidden = false;

    const reviews = await Review.find(filter)
      .populate('customer', 'fullName email')
      .populate('provider', 'fullName serviceCategory')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reviews (Customer submits review for completed booking)
router.post('/', protect, authorize('customer'), async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;
    if (!bookingId || !rating || !comment) {
      return res.status(400).json({ message: 'Booking, rating (1-5), and comment are required.' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (String(booking.customer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only review your own bookings.' });
    }
    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'You can only review completed bookings.' });
    }

    const existing = await Review.findOne({ booking: booking._id });
    if (existing) {
      return res.status(409).json({ message: 'You have already reviewed this booking.' });
    }

    const review = await Review.create({
      booking: booking._id,
      customer: req.user._id,
      provider: booking.provider,
      serviceTitle: booking.serviceTitle,
      rating: Number(rating),
      comment: String(comment).trim(),
    });

    booking.reviewed = true;
    await booking.save();
    await recalcProviderRating(booking.provider);

    await Notification.create({
      recipient: booking.provider,
      recipientRole: 'provider',
      type: 'new_review',
      title: `New ${rating}★ Review`,
      message: `${req.user.fullName} left a review for "${booking.serviceTitle}".`,
    });

    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/reviews/:id/toggle-hide (Admin)
router.patch('/:id/toggle-hide', protect, authorize('admin'), async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    review.hidden = !review.hidden;
    await review.save();
    await recalcProviderRating(review.provider);
    res.json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/reviews/:id (Admin)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    await recalcProviderRating(review.provider);
    res.json({ message: 'Review deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
