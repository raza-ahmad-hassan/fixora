const User = require('../models/User');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');

async function buildLiveContext() {
  const [
    totalCustomers,
    totalProviders,
    pendingProviders,
    approvedProviders,
    totalCategories,
    activeServices,
    totalBookings,
    pendingBookings,
    acceptedBookings,
    completedBookings,
    cancelledBookings,
    totalReviews,
    hiddenReviews,
    openComplaints,
    unreadNotifications,
    topProviders,
    recentPendingProviders,
    recentOpenComplaints,
    recentPendingBookings,
    completedValueAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'provider' }),
    User.countDocuments({ role: 'provider', verificationStatus: 'pending' }),
    User.countDocuments({ role: 'provider', verificationStatus: 'approved' }),
    Category.countDocuments({ status: 'active' }),
    Service.countDocuments({ status: 'active' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'accepted' }),
    Booking.countDocuments({ status: 'completed' }),
    Booking.countDocuments({ status: 'cancelled' }),
    Review.countDocuments(),
    Review.countDocuments({ hidden: true }),
    Complaint.countDocuments({ status: { $in: ['pending', 'under_review'] } }),
    Notification.countDocuments({ recipientRole: 'admin', read: false }),
    User.find({ role: 'provider', verificationStatus: 'approved' })
      .sort({ ratingAvg: -1, completedJobs: -1 })
      .limit(5)
      .select('fullName serviceCategory ratingAvg ratingCount completedJobs city'),
    User.find({ role: 'provider', verificationStatus: 'pending' })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('fullName email serviceCategory city createdAt'),
    Complaint.find({ status: { $in: ['pending', 'under_review'] } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('submittedBy', 'fullName role email')
      .select('subject status description createdAt'),
    Booking.find({ status: 'pending' })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('customer', 'fullName')
      .populate('provider', 'fullName')
      .select('referenceId serviceTitle date timeSlot price status'),
    Booking.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]),
  ]);

  const completedRevenue = completedValueAgg[0]?.total || 0;

  return {
    totalCustomers,
    totalProviders,
    pendingProviders,
    approvedProviders,
    totalCategories,
    activeServices,
    totalBookings,
    pendingBookings,
    acceptedBookings,
    completedBookings,
    cancelledBookings,
    totalReviews,
    hiddenReviews,
    openComplaints,
    unreadNotifications,
    completedRevenue,
    topProviders,
    recentPendingProviders,
    recentOpenComplaints,
    recentPendingBookings,
  };
}

function generateLocalAssistantReply(message, ctx) {
  const q = message.toLowerCase();
  const suggestions = [];

  // Greeting / Help
  if (/^(hi|hello|hey|salam|assalam|help|what can you do)/i.test(q.trim())) {
    return {
      reply: `Hello Admin! I'm the **Fixora AI Assistant**, connected to your live platform database.\n\nHere is a quick snapshot:\n• **Customers:** ${ctx.totalCustomers}\n• **Providers:** ${ctx.totalProviders} (${ctx.pendingProviders} pending verification)\n• **Bookings:** ${ctx.totalBookings} (${ctx.pendingBookings} pending, ${ctx.completedBookings} completed)\n• **Open Complaints:** ${ctx.openComplaints}\n• **Completed Revenue:** Rs. ${ctx.completedRevenue.toLocaleString()}\n\nAsk me about pending verifications, bookings, complaints, top providers, reviews, categories, or recommended next actions.`,
      suggestions: [
        'Which providers need verification?',
        'Give me a daily summary',
        'Show open complaints',
        'What should I prioritize next?',
      ],
      source: 'live-db-assistant',
    };
  }

  // Provider verification queries
  if (q.includes('verif') || q.includes('pending provider') || q.includes('approve')) {
    if (ctx.recentPendingProviders.length === 0) {
      return {
        reply: `Great news! There are currently **0 providers** waiting for verification.\n\n• Total providers: ${ctx.totalProviders}\n• Approved providers: ${ctx.approvedProviders}\n\nKeep monitoring new signups from **Manage Users**.`,
        suggestions: ['Give me a daily summary', 'Show top providers', 'Check pending bookings'],
        source: 'live-db-assistant',
      };
    }
    const list = ctx.recentPendingProviders
      .map(
        (p, i) =>
          `${i + 1}. **${p.fullName}** (${p.serviceCategory || 'General'}) — ${p.city || 'No city'} • \`${p.email}\``
      )
      .join('\n');
    return {
      reply: `There are **${ctx.pendingProviders} provider(s)** waiting for verification:\n\n${list}\n\n**Recommended Action:** Open **Admin → Users & Providers**, filter by *Pending*, verify their details, and approve or reject them so customers can book them.`,
      suggestions: ['Show pending bookings', 'Show open complaints', 'Give me a daily summary'],
      source: 'live-db-assistant',
    };
  }

  // Complaints queries
  if (q.includes('complaint') || q.includes('dispute') || q.includes('issue')) {
    if (ctx.recentOpenComplaints.length === 0) {
      return {
        reply: `There are currently **0 open complaints** or disputes. Platform health looks clean!`,
        suggestions: ['Give me a daily summary', 'Which providers need verification?', 'Review moderation status'],
        source: 'live-db-assistant',
      };
    }
    const list = ctx.recentOpenComplaints
      .map(
        (c, i) =>
          `${i + 1}. **${c.subject}** — *${c.status.replace('_', ' ')}* (by ${c.submittedBy?.fullName || 'User'})`
      )
      .join('\n');
    return {
      reply: `You have **${ctx.openComplaints} open complaint(s)** requiring attention:\n\n${list}\n\n**Recommended Action:** Open **Admin → Complaints** to add a resolution note and move them to *Resolved* or *Under Review*.`,
      suggestions: ['Which providers need verification?', 'Show pending bookings', 'Give me a daily summary'],
      source: 'live-db-assistant',
    };
  }

  // Bookings / Revenue queries
  if (q.includes('booking') || q.includes('order') || q.includes('revenue') || q.includes('earning')) {
    const pendingList = ctx.recentPendingBookings.length
      ? '\n\n**Latest Pending Bookings:**\n' +
        ctx.recentPendingBookings
          .map(
            (b, i) =>
              `${i + 1}. \`${b.referenceId}\` — **${b.serviceTitle}** (${b.date} ${b.timeSlot}) • Rs. ${Number(b.price).toLocaleString()} • Provider: ${b.provider?.fullName || 'N/A'}`
          )
          .join('\n')
      : '';
    return {
      reply: `**Bookings & Revenue Snapshot:**\n• Total Bookings: **${ctx.totalBookings}**\n• Pending: **${ctx.pendingBookings}**\n• Accepted: **${ctx.acceptedBookings}**\n• Completed: **${ctx.completedBookings}**\n• Cancelled: **${ctx.cancelledBookings}**\n• Completed Booking Value: **Rs. ${ctx.completedRevenue.toLocaleString()}**${pendingList}`,
      suggestions: ['What should I prioritize next?', 'Show top providers', 'Show open complaints'],
      source: 'live-db-assistant',
    };
  }

  // Top providers / ratings
  if (q.includes('top') || q.includes('best') || q.includes('rating') || q.includes('provider')) {
    if (ctx.topProviders.length === 0) {
      return {
        reply: `No verified providers are listed yet. Once providers register and you approve them, their ratings and completed job counts will appear here.`,
        suggestions: ['Which providers need verification?', 'Give me a daily summary'],
        source: 'live-db-assistant',
      };
    }
    const list = ctx.topProviders
      .map(
        (p, i) =>
          `${i + 1}. **${p.fullName}** (${p.serviceCategory || 'General'}) — ★ ${Number(p.ratingAvg || 0).toFixed(1)} (${p.ratingCount} reviews, ${p.completedJobs} completed jobs)`
      )
      .join('\n');
    return {
      reply: `**Top Verified Providers:**\n\n${list}`,
      suggestions: ['Show pending bookings', 'Give me a daily summary', 'Review moderation status'],
      source: 'live-db-assistant',
    };
  }

  // Reviews
  if (q.includes('review') || q.includes('feedback') || q.includes('moderat')) {
    return {
      reply: `**Reviews Status:**\n• Total Reviews: **${ctx.totalReviews}**\n• Hidden by Moderation: **${ctx.hiddenReviews}**\n• Visible Reviews: **${ctx.totalReviews - ctx.hiddenReviews}**\n\nYou can hide or remove inappropriate reviews from **Admin → Reviews**.`,
      suggestions: ['Show top providers', 'Show open complaints', 'Give me a daily summary'],
      source: 'live-db-assistant',
    };
  }

  // Categories / Services
  if (q.includes('categor') || q.includes('service')) {
    return {
      reply: `**Catalog Overview:**\n• Active Categories: **${ctx.totalCategories}**\n• Active Provider Services: **${ctx.activeServices}**\n\nYou can add, edit, or toggle service categories from **Admin → Categories**. Keeping core categories (Plumbing, Electrical Work, AC Repair, Painting, Cleaning, Carpentry) active helps customers discover services quickly.`,
      suggestions: ['Give me a daily summary', 'Which providers need verification?'],
      source: 'live-db-assistant',
    };
  }

  // Priority / What next
  if (q.includes('priorit') || q.includes('next') || q.includes('task') || q.includes('work') || q.includes('todo')) {
    const tasks = [];
    if (ctx.pendingProviders > 0) tasks.push(`1. **Verify ${ctx.pendingProviders} pending provider(s)** so they can start receiving bookings.`);
    if (ctx.openComplaints > 0) tasks.push(`${tasks.length + 1}. **Resolve ${ctx.openComplaints} open complaint(s)** to maintain customer trust.`);
    if (ctx.pendingBookings > 0) tasks.push(`${tasks.length + 1}. **Follow up on ${ctx.pendingBookings} pending booking(s)** to ensure quick provider response.`);
    if (ctx.unreadNotifications > 0) tasks.push(`${tasks.length + 1}. **Review ${ctx.unreadNotifications} unread admin notification(s).**`);
    if (ctx.totalCategories === 0) tasks.push(`${tasks.length + 1}. **Create core service categories** (Plumbing, Electrical Work, AC Repair, Painting, Cleaning, Carpentry) so providers can list services.`);
    if (tasks.length === 0) {
      tasks.push('All queues are clear! Focus on onboarding verified service providers and reviewing completed booking quality.');
    }
    return {
      reply: `**Recommended Admin Action Plan:**\n\n${tasks.join('\n')}`,
      suggestions: ['Which providers need verification?', 'Show pending bookings', 'Show open complaints'],
      source: 'live-db-assistant',
    };
  }

  // Default summary
  return {
    reply: `Here is your **Fixora Live Platform Summary** for that query:\n\n• **Users:** ${ctx.totalCustomers} customers, ${ctx.totalProviders} providers (${ctx.approvedProviders} verified, ${ctx.pendingProviders} pending)\n• **Catalog:** ${ctx.totalCategories} active categories, ${ctx.activeServices} active services\n• **Bookings:** ${ctx.totalBookings} total (${ctx.pendingBookings} pending, ${ctx.acceptedBookings} accepted, ${ctx.completedBookings} completed)\n• **Completed Value:** Rs. ${ctx.completedRevenue.toLocaleString()}\n• **Reviews:** ${ctx.totalReviews} (${ctx.hiddenReviews} hidden)\n• **Open Complaints:** ${ctx.openComplaints}\n\nTry asking specifically about *verifications*, *bookings*, *complaints*, *top providers*, *reviews*, or *what to prioritize next*.`,
    suggestions: suggestions.length
      ? suggestions
      : [
          'What should I prioritize next?',
          'Which providers need verification?',
          'Show pending bookings',
          'Show open complaints',
        ],
    source: 'live-db-assistant',
  };
}

async function askAdminAssistant(message) {
  const ctx = await buildLiveContext();

  // Optional Gemini API integration when GEMINI_API_KEY is configured in server/.env
  if (process.env.GEMINI_API_KEY) {
    try {
      const prompt = `You are the Fixora Admin AI Assistant helping manage a home services marketplace (Plumbing, Electrical Work, AC Repair, Painting, Cleaning, Carpentry, Appliance Installation).
Use this LIVE database context to answer accurately, concisely, and helpfully in markdown:
${JSON.stringify(ctx, null, 2)}

Admin Question: ${message}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            reply: text,
            suggestions: [
              'What should I prioritize next?',
              'Which providers need verification?',
              'Show pending bookings',
            ],
            source: 'gemini-ai',
            stats: ctx,
          };
        }
      }
    } catch (err) {
      console.warn('[AI Assistant] External Gemini call failed, falling back to live DB assistant:', err.message);
    }
  }

  const local = generateLocalAssistantReply(message, ctx);
  return { ...local, stats: ctx };
}

module.exports = { askAdminAssistant, buildLiveContext };
