const crypto = require('crypto');
const express = require('express');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, signToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      role = 'customer',
      phone = '',
      city = '',
      address = '',
      serviceCategory = '',
      experience = 0,
      bio = '',
      adminSetupKey = '',
    } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }
    if (!['customer', 'provider', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role selected.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // Secure Admin registration: first admin can register cleanly (no demo accounts!),
    // subsequent admin registrations require ADMIN_SETUP_KEY from server/.env
    if (role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount > 0) {
        const expectedKey = process.env.ADMIN_SETUP_KEY;
        if (!expectedKey || adminSetupKey !== expectedKey) {
          return res.status(403).json({
            message: 'An admin already exists. Provide the valid Admin Setup Key to create another admin account.',
          });
        }
      }
    }

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      password,
      role,
      phone,
      city,
      address,
      serviceCategory: role === 'provider' ? serviceCategory : '',
      experience: role === 'provider' ? Number(experience) || 0 : 0,
      bio: role === 'provider' ? bio : '',
      verificationStatus: role === 'provider' ? 'pending' : 'approved',
    });

    if (role === 'provider') {
      await Notification.create({
        recipientRole: 'admin',
        type: 'provider_signup',
        title: 'New Provider Pending Verification',
        message: `${user.fullName} registered as a ${user.serviceCategory || 'Service'} provider and awaits verification.`,
      });
    } else if (role === 'customer') {
      await Notification.create({
        recipientRole: 'admin',
        type: 'customer_signup',
        title: 'New Customer Registered',
        message: `${user.fullName} joined Fixora as a customer.`,
      });
    }

    const token = signToken(user);
    res.status(201).json({ token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        message: `This account is registered as a ${user.role}. Please use the ${user.role} portal login.`,
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'This account is deactivated. Please contact Fixora Admin.' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Login failed.' });
  }
});

// GET /api/auth/admin-exists (helps frontend know if first-time admin setup is open)
router.get('/admin-exists', async (req, res) => {
  try {
    const count = await User.countDocuments({ role: 'admin' });
    res.json({ exists: count > 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const allowed = ['fullName', 'phone', 'city', 'address', 'bio', 'serviceCategory', 'experience', 'avatar'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (updates.fullName !== undefined && String(updates.fullName).trim().length < 2) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Could not update profile.' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Provide current password and a new password (min 6 chars).' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update password.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Please enter your email address.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'No account found with this email address.' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        message: `This email belongs to a ${user.role} account. Please use the ${user.role} portal.`,
      });
    }

    // Admin accounts require ADMIN_SETUP_KEY to reset (never expose a reset code publicly)
    if (user.role === 'admin') {
      return res.json({
        method: 'admin_setup_key',
        message: 'For security, enter your Admin Setup Key and new password below to reset the Admin password.',
      });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(resetCode).digest('hex');

    user.resetPasswordCodeHash = codeHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await Notification.create({
      recipientRole: 'admin',
      type: 'password_reset',
      title: 'Password Reset Requested',
      message: `${user.fullName} (${user.email}) requested a password reset.`,
    });

    return res.json({
      method: 'code',
      message: 'A 6-digit reset code has been generated. It expires in 15 minutes.',
      resetCode,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Could not process password reset request.' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, role, resetCode, adminSetupKey, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ message: 'Email and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+resetPasswordCodeHash +resetPasswordExpires +password'
    );

    if (!user) {
      return res.status(404).json({ message: 'No account found with this email address.' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        message: `This email belongs to a ${user.role} account. Please use the ${user.role} portal.`,
      });
    }

    if (user.role === 'admin') {
      const expectedKey = process.env.ADMIN_SETUP_KEY;
      if (!expectedKey || adminSetupKey !== expectedKey) {
        return res.status(403).json({
          message: 'Invalid Admin Setup Key. Password was not changed.',
        });
      }
    } else {
      if (!resetCode) {
        return res.status(400).json({ message: 'Please enter the 6-digit reset code.' });
      }
      if (!user.resetPasswordCodeHash || !user.resetPasswordExpires) {
        return res.status(400).json({ message: 'No active reset request found. Request a new code first.' });
      }
      if (user.resetPasswordExpires.getTime() < Date.now()) {
        return res.status(400).json({ message: 'Reset code has expired. Please request a new code.' });
      }
      const submittedHash = crypto.createHash('sha256').update(String(resetCode).trim()).digest('hex');
      if (submittedHash !== user.resetPasswordCodeHash) {
        return res.status(400).json({ message: 'Invalid reset code. Please check and try again.' });
      }
    }

    user.password = newPassword;
    user.resetPasswordCodeHash = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.json({ message: 'Password reset successfully! You can now sign in with your new password.' });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Could not reset password.' });
  }
});

module.exports = router;
