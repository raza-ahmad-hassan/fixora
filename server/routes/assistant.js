const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const { getDbStatus } = require('../config/db');
const { askAdminAssistant } = require('../utils/assistant');

const router = express.Router();

// Optional JWT decode so guests can still use the assistant safely
async function resolveUser(req) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(decoded.id).select('-password');
  } catch {
    return null;
  }
}

const SERVICE_GUIDE = [
  { key: 'plumb', name: 'Plumbing', price: 'From Rs. 1,200', desc: 'Leak fixes, pipe repairs, faucet & bathroom fittings.' },
  { key: 'electr', name: 'Electrical Work', price: 'From Rs. 1,500', desc: 'Wiring, breaker panels, switches & safety inspections.' },
  { key: 'ac', name: 'AC Repair', price: 'From Rs. 2,000', desc: 'Split AC servicing, gas refill, cleaning & installation.' },
  { key: 'paint', name: 'Painting', price: 'From Rs. 3,500', desc: 'Interior walls, exterior touch-ups & smooth finishes.' },
  { key: 'clean', name: 'Cleaning', price: 'From Rs. 2,200', desc: 'Deep kitchen, bathroom, sofa & full home cleaning.' },
  { key: 'carpent', name: 'Carpentry', price: 'From Rs. 1,800', desc: 'Furniture assembly, door locks, cabinets & woodwork.' },
];

// POST /api/assistant (Role-aware AI helper for Guests, Customers, Providers & Admins)
router.post('/', async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ message: 'Please type a question.' });
    }

    const dbConnected = getDbStatus().connected;
    const user = dbConnected ? await resolveUser(req) : null;

    // Admins get the full live MongoDB platform assistant
    if (user?.role === 'admin' && dbConnected) {
      const result = await askAdminAssistant(message);
      return res.json({ ...result, role: 'admin' });
    }

    const q = message.toLowerCase();

    // Customer personal booking lookup
    if (user?.role === 'customer' && dbConnected && (q.includes('booking') || q.includes('order') || q.includes('status'))) {
      const myBookings = await Booking.find({ customer: user._id }).sort({ createdAt: -1 }).limit(5);
      if (myBookings.length === 0) {
        return res.json({
          reply: `Hi **${user.fullName}**! You don't have any bookings yet. Open **Services & Providers** from the sidebar to book a verified technician.`,
          suggestions: ['How do I book a service?', 'What services are available?', 'Show starting prices'],
          role: 'customer',
        });
      }
      const list = myBookings
        .map((b, i) => `${i + 1}. \`${b.referenceId}\` — **${b.serviceTitle}** (${b.date} ${b.timeSlot}) • *${b.status}*`)
        .join('\n');
      return res.json({
        reply: `Here are your latest bookings, **${user.fullName}**:\n\n${list}\n\nYou can cancel pending bookings or review completed ones in the **Customer Portal**.`,
        suggestions: ['What services are available?', 'How do I submit a complaint?'],
        role: 'customer',
      });
    }

    // Provider personal stats & bookings lookup
    if (user?.role === 'provider' && dbConnected && (q.includes('booking') || q.includes('job') || q.includes('stat') || q.includes('earning') || q.includes('rating'))) {
      const [pending, accepted, completed, serviceCount] = await Promise.all([
        Booking.countDocuments({ provider: user._id, status: 'pending' }),
        Booking.countDocuments({ provider: user._id, status: 'accepted' }),
        Booking.countDocuments({ provider: user._id, status: 'completed' }),
        Service.countDocuments({ provider: user._id, status: 'active' }),
      ]);
      return res.json({
        reply: `**Provider Snapshot for ${user.fullName}:**\n• Verification: **${user.verificationStatus}**\n• Active Services: **${serviceCount}**\n• Pending Requests: **${pending}**\n• Accepted Jobs: **${accepted}**\n• Completed Jobs: **${completed}**\n• Average Rating: **★ ${Number(user.ratingAvg || 0).toFixed(1)}** (${user.ratingCount || 0} reviews)\n\nTip: Respond quickly to pending requests in **Booking Requests** to boost your rating.`,
        suggestions: ['How do I get verified?', 'How do I add a service?', 'What categories are popular?'],
        role: 'provider',
      });
    }

    // Specific service recommendations
    const matchedService = SERVICE_GUIDE.find((s) => q.includes(s.key));
    if (matchedService) {
      return res.json({
        reply: `**${matchedService.name}** (${matchedService.price})\n${matchedService.desc}\n\nGo to **Services & Providers** in the sidebar and filter by **${matchedService.name}** to compare verified professionals and book a time slot.`,
        suggestions: ['How do I book a service?', 'What services are available?', 'Show starting prices'],
        role: user?.role || 'guest',
      });
    }

    // Prices
    if (q.includes('price') || q.includes('cost') || q.includes('rate') || q.includes('pkr')) {
      const lines = SERVICE_GUIDE.map((s) => `• **${s.name}:** ${s.price}`).join('\n');
      return res.json({
        reply: `**Typical Fixora Starting Prices (PKR):**\n${lines}\n\nExact prices are set by each verified Service Provider on their service listing.`,
        suggestions: ['How do I book a service?', 'I need a plumber', 'I need AC repair'],
        role: user?.role || 'guest',
      });
    }

    // How to book
    if (q.includes('book') || q.includes('hire') || q.includes('how')) {
      return res.json({
        reply: `**How to book a service on Fixora:**\n1. Open **Services & Providers** from the sidebar.\n2. Search or pick a category (Plumbing, Electrical Work, AC Repair, Painting, Cleaning, Carpentry).\n3. Click **Book Now**, select a future date, time slot, address, and payment method.\n4. Track live updates inside your **Customer Portal**.`,
        suggestions: ['Show starting prices', 'What services are available?', 'How do I become a provider?'],
        role: user?.role || 'guest',
      });
    }

    // Provider onboarding
    if (q.includes('verif') || q.includes('provider') || q.includes('join')) {
      return res.json({
        reply: `To join as a **Service Provider**:\n1. Open the **Provider Portal** from the sidebar and register your account.\n2. Add your services (with PKR pricing) and set your weekly availability.\n3. The **Admin** reviews and approves your verification badge so customers can book with confidence.`,
        suggestions: ['What services are available?', 'Show starting prices'],
        role: user?.role || 'guest',
      });
    }

    // Default helpful response
    return res.json({
      reply: `Hi${user ? ` **${user.fullName}**` : ''}! I'm the **Fixora AI Helper**. I can help you:\n• Find the right home service (Plumbing, Electrical, AC Repair, Painting, Cleaning, Carpentry)\n• Check typical PKR starting prices\n• Guide you through booking a service or joining as a provider\n${user?.role === 'customer' ? '• Check your **booking status**' : user?.role === 'provider' ? '• Review your **provider stats & pending jobs**' : ''}`,
      suggestions:
        user?.role === 'provider'
          ? ['Check my provider stats', 'How do I get verified?', 'Show starting prices']
          : user?.role === 'customer'
            ? ['Check my booking status', 'What services are available?', 'Show starting prices']
            : ['What services are available?', 'Show starting prices', 'How do I book a service?'],
      role: user?.role || 'guest',
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Assistant error.' });
  }
});

module.exports = router;
