const express = require('express');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// POST /api/complaints (Authenticated customer or provider)
router.post('/', protect, async (req, res) => {
  try {
    const { subject, description, bookingId } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ message: 'Subject and description are required.' });
    }

    const complaint = await Complaint.create({
      submittedBy: req.user._id,
      booking: bookingId || null,
      subject: String(subject).trim(),
      description: String(description).trim(),
      status: 'pending',
    });

    await Notification.create({
      recipientRole: 'admin',
      type: 'new_complaint',
      title: 'New Complaint Submitted',
      message: `${req.user.fullName} (${req.user.role}): ${complaint.subject}`,
    });

    res.status(201).json(complaint);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/complaints/mine
router.get('/mine', protect, async (req, res) => {
  try {
    const complaints = await Complaint.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/complaints (Admin)
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    const complaints = await Complaint.find(filter)
      .populate('submittedBy', 'fullName email role')
      .populate('booking', 'referenceId serviceTitle')
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/complaints/:id (Admin updates status/resolution)
router.patch('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, resolutionNote } = req.body;
    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status, resolutionNote: resolutionNote || '' },
      { new: true, runValidators: true }
    );
    if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

    await Notification.create({
      recipient: complaint.submittedBy,
      recipientRole: 'customer',
      type: 'complaint_update',
      title: `Complaint Updated: ${complaint.subject}`,
      message: `Status changed to ${status.replace('_', ' ')}.${resolutionNote ? ' Note: ' + resolutionNote : ''}`,
    });

    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
