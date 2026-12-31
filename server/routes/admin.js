const express = require('express');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
const { askAdminAssistant, buildLiveContext } = require('../utils/assistant');

const router = express.Router();

// All admin routes require admin role
router.use(protect, authorize('admin'));

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await buildLiveContext();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const { role, status, verificationStatus, q } = req.query;
    const filter = {};
    if (role && role !== 'all') filter.role = role;
    if (status && status !== 'all') filter.status = status;
    if (verificationStatus && verificationStatus !== 'all') {
      filter.verificationStatus = verificationStatus;
    }
    if (q) {
      filter.$or = [
        { fullName: new RegExp(q, 'i') },
        { email: new RegExp(q, 'i') },
        { city: new RegExp(q, 'i') },
        { serviceCategory: new RegExp(q, 'i') },
      ];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/admin/users/:id/status
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ message: 'Status must be active or inactive.' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/admin/providers/:id/verification
router.patch('/providers/:id/verification', async (req, res) => {
  try {
    const { verificationStatus, verificationNote } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(verificationStatus)) {
      return res.status(400).json({ message: 'Invalid verification status.' });
    }

    const provider = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'provider' },
      { verificationStatus, verificationNote: verificationNote || '' },
      { new: true }
    ).select('-password');
    if (!provider) return res.status(404).json({ message: 'Provider not found.' });

    await Notification.create({
      recipient: provider._id,
      recipientRole: 'provider',
      type: 'verification_update',
      title: `Verification ${verificationStatus.charAt(0).toUpperCase() + verificationStatus.slice(1)}`,
      message: `Your Fixora provider verification status is now "${verificationStatus}".${verificationNote ? ' Note: ' + verificationNote : ''}`,
    });

    res.json(provider);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/assistant (Admin AI Chatbot)
router.post('/assistant', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Please enter a message for the AI Assistant.' });
    }
    const result = await askAdminAssistant(String(message).trim());
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message || 'AI Assistant error.' });
  }
});

module.exports = router;
