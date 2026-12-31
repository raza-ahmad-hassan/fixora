const express = require('express');
const Service = require('../models/Service');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const CATEGORY_IMAGE_MAP = {
  plumbing: '/images/service-plumbing.jpg',
  'electrical work': '/images/service-electrical.jpg',
  electrical: '/images/service-electrical.jpg',
  'ac repair': '/images/service-ac-repair.jpg',
  painting: '/images/service-painting.jpg',
  cleaning: '/images/service-cleaning.jpg',
  carpentry: '/images/service-carpentry.jpg',
  'appliance installation': '/images/service-electrical.jpg',
};

// GET /api/services (Public with search & filter)
router.get('/', async (req, res) => {
  try {
    const { q, category, providerId, includeInactive } = req.query;
    const filter = {};
    if (includeInactive !== 'true') filter.status = 'active';
    if (category && category !== 'All') filter.category = new RegExp(`^${category}$`, 'i');
    if (providerId) filter.provider = providerId;
    if (q) {
      filter.$or = [
        { title: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { category: new RegExp(q, 'i') },
      ];
    }

    const services = await Service.find(filter)
      .populate('provider', 'fullName city ratingAvg ratingCount verificationStatus experience completedJobs status')
      .sort({ createdAt: -1 });

    // Only return services belonging to active providers when public
    const visible = includeInactive === 'true'
      ? services
      : services.filter((s) => s.provider && s.provider.status === 'active');

    res.json(visible);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/services/mine (Provider)
router.get('/mine', protect, authorize('provider'), async (req, res) => {
  try {
    const services = await Service.find({ provider: req.user._id }).sort({ createdAt: -1 });
    res.json(services);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/services/:id
router.get('/:id', async (req, res) => {
  try {
    const service = await Service.findById(req.params.id).populate(
      'provider',
      'fullName email phone city address bio experience ratingAvg ratingCount completedJobs verificationStatus availability'
    );
    if (!service) return res.status(404).json({ message: 'Service not found.' });
    res.json(service);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/services (Provider)
router.post('/', protect, authorize('provider'), async (req, res) => {
  try {
    const { title, category, description, price, duration, city, image, status } = req.body;
    if (!title || !category || !description || price === undefined) {
      return res.status(400).json({ message: 'Title, category, description, and price are required.' });
    }

    const defaultImg = CATEGORY_IMAGE_MAP[String(category).toLowerCase()] || '/images/service-plumbing.jpg';
    const service = await Service.create({
      provider: req.user._id,
      title: String(title).trim(),
      category: String(category).trim(),
      description: String(description).trim(),
      price: Number(price),
      duration: duration || '1-2 hours',
      city: city || req.user.city || '',
      image: image || defaultImg,
      status: status || 'active',
    });

    res.status(201).json(service);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/services/:id (Provider owns or Admin)
router.put('/:id', protect, authorize('provider', 'admin'), async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service not found.' });
    if (req.user.role === 'provider' && String(service.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit your own services.' });
    }

    const updated = await Service.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/services/:id (Provider owns or Admin)
router.delete('/:id', protect, authorize('provider', 'admin'), async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service not found.' });
    if (req.user.role === 'provider' && String(service.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own services.' });
    }
    await service.deleteOne();
    res.json({ message: 'Service deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
