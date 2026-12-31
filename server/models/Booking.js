const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    referenceId: {
      type: String,
      unique: true,
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    serviceTitle: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: String, required: [true, 'Booking date is required'] },
    timeSlot: { type: String, required: [true, 'Time slot is required'] },
    address: { type: String, required: [true, 'Service address is required'], trim: true },
    city: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    paymentMethod: {
      type: String,
      enum: ['Cash on Service', 'Bank Transfer', 'Card on Arrival'],
      default: 'Cash on Service',
    },
    price: { type: Number, default: 0, min: 0 },
    proposedPrice: { type: Number, default: 0, min: 0 },
    agreedPrice: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'completed', 'rejected', 'cancelled'],
      default: 'pending',
    },
    statusReason: { type: String, trim: true, default: '' },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
