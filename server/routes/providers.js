const express = require('express');
const User = require('../models/User');
const Service = require('../models/Service');
const Review = require('../models/Review');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/providers (Public directory)
router.get('/', async (req, res) => {
  try {
    const { category, city, q, verifiedOnly } = req.query;
    const filter = { role: 'provider', status: 'active' };
    if (verifiedOnly === 'true') filter.verificationStatus = 'approved';
    if (category && category !== 'All') filter.serviceCategory = new RegExp(category, 'i');
    if (city) filter.city = new RegExp(city, 'i');
    if (q) {
      filter.$or = [
        { fullName: new RegExp(q, 'i') },
        { serviceCategory: new RegExp(q, 'i') },
        { bio: new RegExp(q, 'i') },
      ];
    }

    const providers = await User.find(filter)
      .select('-password')
      .sort({ verificationStatus: 1, ratingAvg: -1, createdAt: -1 });
    res.json(providers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/providers/availability (Provider updates weekly schedule)
router.put('/availability', protect, authorize('provider'), async (req, res) => {
  try {
    const { availability } = req.body;
    if (!Array.isArray(availability)) {
      return res.status(400).json({ message: 'Availability must be an array of days.' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { availability },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/providers/:id (Public details with services & visible reviews)
router.get('/:id', async (req, res) => {
  try {
    const provider = await User.findOne({ _id: req.params.id, role: 'provider' }).select('-password');
    if (!provider) return res.status(404).json({ message: 'Provider not found.' });

    const [services, reviews] = await Promise.all([
      Service.find({ provider: provider._id, status: 'active' }).sort({ createdAt: -1 }),
      Review.find({ provider: provider._id, hidden: false })
        .populate('customer', 'fullName')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ provider, services, reviews });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
