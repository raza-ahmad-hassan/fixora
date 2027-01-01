const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    available: { type: Boolean, default: true },
    slots: [
      {
        start: { type: String, required: true },
        end: { type: String, required: true },
      },
    ],
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'provider', 'admin'],
      default: 'customer',
    },
    phone: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    avatar: { type: String, default: '' },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    resetPasswordCodeHash: { type: String, select: false, default: null },
    resetPasswordExpires: { type: Date, select: false, default: null },
    // Provider-specific fields
    serviceCategory: { type: String, trim: true, default: '' },
    experience: { type: Number, default: 0, min: 0 },
    bio: { type: String, trim: true, default: '', maxlength: 800 },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: function () {
        return this.role === 'provider' ? 'pending' : 'approved';
      },
    },
    verificationNote: { type: String, trim: true, default: '' },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    completedJobs: { type: Number, default: 0, min: 0 },
    availability: {
      type: [availabilitySlotSchema],
      default: [
        { day: 'Monday', available: true, slots: [{ start: '09:00', end: '17:00' }] },
        { day: 'Tuesday', available: true, slots: [{ start: '09:00', end: '17:00' }] },
        { day: 'Wednesday', available: true, slots: [{ start: '09:00', end: '17:00' }] },
        { day: 'Thursday', available: true, slots: [{ start: '09:00', end: '17:00' }] },
        { day: 'Friday', available: true, slots: [{ start: '09:00', end: '17:00' }] },
        { day: 'Saturday', available: true, slots: [{ start: '10:00', end: '15:00' }] },
        { day: 'Sunday', available: false, slots: [] },
      ],
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
