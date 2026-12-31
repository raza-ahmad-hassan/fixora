const express = require('express');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

function generateRef() {
  return `FX-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;
}

// POST /api/bookings (Customer creates booking)
router.post('/', protect, authorize('customer'), async (req, res) => {
  try {
    const { serviceId, date, timeSlot, address, city, phone, notes, paymentMethod, proposedPrice } = req.body;
    if (!serviceId || !date || !timeSlot || !address) {
      return res.status(400).json({ message: 'Service, date, time slot, and address are required.' });
    }

    const service = await Service.findById(serviceId).populate('provider', 'fullName status');
    if (!service || service.status !== 'active') {
      return res.status(404).json({ message: 'Selected service is unavailable.' });
    }

    // Prevent double booking on same provider/date/timeSlot
    const clash = await Booking.findOne({
      provider: service.provider._id,
      date,
      timeSlot,
      status: { $in: ['pending', 'accepted'] },
    });
    if (clash) {
      return res.status(409).json({
        message: 'This provider already has a booking at that date and time slot. Please pick another slot.',
      });
    }

    const booking = await Booking.create({
      referenceId: generateRef(),
      customer: req.user._id,
      provider: service.provider._id,
      service: service._id,
      serviceTitle: service.title,
      category: service.category,
      date,
      timeSlot,
      address,
      city: city || req.user.city || '',
      phone: phone || req.user.phone || '',
      notes: notes || '',
      paymentMethod: paymentMethod || 'Cash on Service',
      proposedPrice: proposedPrice ? Math.max(0, Number(proposedPrice)) : 0,
      agreedPrice: 0,
      price: proposedPrice ? Math.max(0, Number(proposedPrice)) : Number(service.price || 0),
      status: 'pending',
    });

    await Promise.all([
      Notification.create({
        recipient: service.provider._id,
        recipientRole: 'provider',
        type: 'new_booking',
        title: 'New Booking Request',
        message: `${req.user.fullName} requested "${service.title}" on ${date} (${timeSlot}).`,
      }),
      Notification.create({
        recipientRole: 'admin',
        type: 'new_booking',
        title: `Booking ${booking.referenceId} Created`,
        message: `${req.user.fullName} booked ${service.title} with ${service.provider.fullName}.`,
      }),
    ]);

    const populated = await Booking.findById(booking._id)
      .populate('customer', 'fullName email phone')
      .populate('provider', 'fullName email phone city serviceCategory');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bookings/mine (Customer)
router.get('/mine', protect, authorize('customer'), async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('provider', 'fullName email phone city serviceCategory ratingAvg')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bookings/provider (Provider)
router.get('/provider', protect, authorize('provider'), async (req, res) => {
  try {
    const bookings = await Booking.find({ provider: req.user._id })
      .populate('customer', 'fullName email phone city address')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bookings/provider/payments (Provider daily & monthly payment statement)
router.get('/provider/payments', protect, authorize('provider'), async (req, res) => {
  try {
    const bookings = await Booking.find({ provider: req.user._id })
      .populate('customer', 'fullName email phone')
      .sort({ date: -1, createdAt: -1 });

    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);

    const completed = bookings.filter((b) => b.status === 'completed');
    const pendingValue = bookings
      .filter((b) => ['pending', 'accepted'].includes(b.status))
      .reduce((sum, b) => sum + Number(b.agreedPrice || b.proposedPrice || b.price || 0), 0);

    const getAmount = (b) => Number(b.agreedPrice || b.proposedPrice || b.price || 0);

    const totalEarned = completed.reduce((sum, b) => sum + getAmount(b), 0);
    const todayEarned = completed
      .filter((b) => (b.date || '').slice(0, 10) === todayStr)
      .reduce((sum, b) => sum + getAmount(b), 0);
    const monthEarned = completed
      .filter((b) => (b.date || '').slice(0, 7) === monthStr)
      .reduce((sum, b) => sum + getAmount(b), 0);

    const dailyMap = new Map();
    const monthlyMap = new Map();

    for (const b of completed) {
      const amt = getAmount(b);
      const dayKey = (b.date || b.updatedAt?.toISOString().slice(0, 10) || todayStr).slice(0, 10);
      const monthKey = dayKey.slice(0, 7);

      const dEntry = dailyMap.get(dayKey) || { date: dayKey, jobs: 0, amount: 0 };
      dEntry.jobs += 1;
      dEntry.amount += amt;
      dailyMap.set(dayKey, dEntry);

      const mEntry = monthlyMap.get(monthKey) || { month: monthKey, jobs: 0, amount: 0 };
      mEntry.jobs += 1;
      mEntry.amount += amt;
      monthlyMap.set(monthKey, mEntry);
    }

    const dailyStatement = Array.from(dailyMap.values()).sort((a, b) => b.date.localeCompare(a.date));
    const monthlyStatement = Array.from(monthlyMap.values()).sort((a, b) => b.month.localeCompare(a.month));

    res.json({
      summary: {
        todayEarned,
        monthEarned,
        totalEarned,
        pendingValue,
        completedCount: completed.length,
        totalBookings: bookings.length,
      },
      dailyStatement,
      monthlyStatement,
      transactions: bookings.map((b) => ({
        _id: b._id,
        referenceId: b.referenceId,
        date: b.date,
        customerName: b.customer?.fullName || 'Customer',
        serviceTitle: b.serviceTitle,
        paymentMethod: b.paymentMethod,
        status: b.status,
        amount: getAmount(b),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bookings (Admin)
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;

    const bookings = await Booking.find(filter)
      .populate('customer', 'fullName email phone')
      .populate('provider', 'fullName email phone serviceCategory')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/bookings/:id/cancel (Customer)
router.patch('/:id/cancel', protect, authorize('customer'), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (String(booking.customer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking.' });
    }
    if (!['pending', 'accepted'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot cancel a ${booking.status} booking.` });
    }

    booking.status = 'cancelled';
    booking.statusReason = req.body.reason || 'Cancelled by customer';
    await booking.save();

    await Notification.create({
      recipient: booking.provider,
      recipientRole: 'provider',
      type: 'booking_cancelled',
      title: `Booking ${booking.referenceId} Cancelled`,
      message: `Customer cancelled "${booking.serviceTitle}" scheduled for ${booking.date}.`,
    });

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/bookings/:id/status (Provider updates booking status)
router.patch('/:id/status', protect, authorize('provider'), async (req, res) => {
  try {
    const { status, reason, agreedPrice } = req.body;
    if (!['accepted', 'rejected', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status transition.' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (String(booking.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to update this booking.' });
    }

    const prevStatus = booking.status;
    booking.status = status;
    if (reason) booking.statusReason = reason;
    if (agreedPrice !== undefined && agreedPrice !== '') {
      const val = Math.max(0, Number(agreedPrice) || 0);
      booking.agreedPrice = val;
      booking.price = val;
    }
    await booking.save();

    if (status === 'completed' && prevStatus !== 'completed') {
      await User.findByIdAndUpdate(req.user._id, { $inc: { completedJobs: 1 } });
    }

    await Notification.create({
      recipient: booking.customer,
      recipientRole: 'customer',
      type: `booking_${status}`,
      title: `Booking ${booking.referenceId} ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your "${booking.serviceTitle}" booking on ${booking.date} is now ${status}.`,
    });

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/bookings/:id/admin-status (Admin override)
router.patch('/:id/admin-status', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, reason } = req.body;
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status, statusReason: reason || 'Updated by admin' },
      { new: true, runValidators: true }
    );
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
