const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const { getDbStatus } = require('../config/db');
const { askAdminAssistant } = require('../utils/assistant');
const { detectLanguage, callGemini, getDefaultSuggestions } = require('../utils/multilingual');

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
  { key: 'plumb', name: 'Plumbing', desc: 'Leak fixes, pipe repairs, faucet & bathroom fittings.' },
  { key: 'electr', name: 'Electrical Work', desc: 'Wiring, breaker panels, switches & safety inspections.' },
  { key: 'ac', name: 'AC Repair', desc: 'Split AC servicing, gas refill, cleaning & installation.' },
  { key: 'paint', name: 'Painting', desc: 'Interior walls, exterior touch-ups & smooth finishes.' },
  { key: 'clean', name: 'Cleaning', desc: 'Deep kitchen, bathroom, sofa & full home cleaning.' },
  { key: 'carpent', name: 'Carpentry', desc: 'Furniture assembly, door locks, cabinets & woodwork.' },
  { key: 'applian', name: 'Appliance Installation', desc: 'Washing machines, TV mounting, geysers & kitchen appliances.' },
];

function buildLocalMultilingualReply({ message, lang, user, myBookings, providerStats }) {
  const q = message.toLowerCase();
  const role = user?.role || 'guest';
  const suggestions = getDefaultSuggestions(lang, role);

  // Customer personal bookings lookup
  if (role === 'customer' && myBookings && (q.includes('booking') || q.includes('order') || q.includes('status') || /(بکنگ|آرڈر|حجز|حالة)/.test(message))) {
    if (myBookings.length === 0) {
      if (lang === 'urdu') {
        return { reply: `السلام علیکم **${user.fullName}**! آپ کی ابھی کوئی بکنگ نہیں ہے۔ سائیڈ بار سے **Services & Providers** کھولیں اور اپنی مرضی کا ٹیکنیشن بُک کریں۔`, suggestions };
      }
      if (lang === 'arabic') {
        return { reply: `مرحباً **${user.fullName}**! لا توجد لديك حجوزات حتى الآن. افتح **Services & Providers** لحجز مزود خدمة موثوق.`, suggestions };
      }
      if (lang === 'roman_urdu') {
        return { reply: `Salam **${user.fullName}**! Aap ki abhi koi booking nahi hai. Sidebar se **Services & Providers** khol kar verified technician book karein.`, suggestions };
      }
      return { reply: `Hi **${user.fullName}**! You don't have any bookings yet. Open **Services & Providers** from the sidebar to book a verified technician.`, suggestions };
    }
    const list = myBookings
      .map((b, i) => `${i + 1}. \`${b.referenceId}\` — **${b.serviceTitle}** (${b.date} ${b.timeSlot}) • *${b.status}*`)
      .join('\n');
    return { reply: `**${user.fullName}** — latest bookings:\n\n${list}`, suggestions };
  }

  // Provider personal stats lookup
  if (role === 'provider' && providerStats && (q.includes('booking') || q.includes('job') || q.includes('stat') || q.includes('rating') || /(اعداد|کمائی|إحصائيات)/.test(message))) {
    return {
      reply: `**${user.fullName} — Provider Snapshot:**\n• Verification: **${user.verificationStatus}**\n• Active Services: **${providerStats.serviceCount}**\n• Pending Requests: **${providerStats.pending}**\n• Accepted Jobs: **${providerStats.accepted}**\n• Completed Jobs: **${providerStats.completed}**\n• Average Rating: **★ ${Number(user.ratingAvg || 0).toFixed(1)}** (${user.ratingCount || 0} reviews)`,
      suggestions,
    };
  }

  // Urdu fallback
  if (lang === 'urdu') {
    if (/(قیمت|کرایہ|ریٹ|پیسے)/.test(message)) {
      return {
        reply: `**فکسورا پر قیمتیں لچکدار (Custom Quote) ہیں:**\nکسٹمر اور سروس پرووائیڈر کام کی نوعیت کے مطابق آپس میں قیمت طے کرتے ہیں۔ بکنگ کے وقت آپ اپنا بجٹ بھی لکھ سکتے ہیں۔`,
        suggestions,
      };
    }
    if (/(بک|بکنگ|کیسے|طریقہ)/.test(message)) {
      return {
        reply: `**فکسورا پر سروس بک کرنے کا طریقہ:**\n1. سائیڈ بار سے **Services & Providers** کھولیں۔\n2. کیٹیگری منتخب کریں (پلمبنگ، الیکٹریکل، اے سی ریپیئر، پینٹنگ، کلیننگ، کارپینٹری)۔\n3. **Book Now** پر کلک کر کے تاریخ، وقت اور پتہ درج کریں۔\n4. **Customer Portal** میں اپنی بکنگ کا لائیو اسٹیٹس دیکھیں۔`,
        suggestions,
      };
    }
    if (/(پاسورڈ|بھول|ری سیٹ)/.test(message)) {
      return {
        reply: `**پاسورڈ ری سیٹ کرنے کا طریقہ:**\nلاگ ان صفحے پر **Forgot Password?** پر کلک کریں، اپنا ای میل درج کریں، اور اسکرین پر دی گئی ہدایات کے مطابق نیا پاسورڈ سیٹ کریں۔`,
        suggestions,
      };
    }
    return {
      reply: `السلام علیکم${user ? ` **${user.fullName}**` : ''}! میں **Fixora AI اسسٹنٹ** ہوں۔ میں آپ کی اردو، انگریزی، عربی اور دیگر زبانوں میں مدد کر سکتا ہوں:\n• ہوم سروسز: پلمبنگ، الیکٹریکل ورک، اے سی ریپیئر، پینٹنگ، کلیننگ، کارپینٹری\n• بکنگ کا طریقہ اور لچکدار قیمتیں\n• پرووائیڈر بننے اور پاسورڈ ری سیٹ کرنے میں مدد`,
      suggestions,
    };
  }

  // Arabic fallback
  if (lang === 'arabic') {
    if (/(سعر|أسعار|تكلفة|كم)/.test(message)) {
      return {
        reply: `**التسعير المرن في Fixora:**\nلا توجد أسعار ثابتة إجبارية؛ يتفق العميل ومزود الخدمة مباشرة على السعر المناسب حسب حجم العمل.`,
        suggestions,
      };
    }
    if (/(حجز|احجز|كيف|طريقة)/.test(message)) {
      return {
        reply: `**كيفية حجز خدمة على Fixora:**\n1. افتح **Services & Providers** من القائمة الجانبية.\n2. اختر الخدمة (سباكة، كهرباء، تكييف، دهان، تنظيف، نجارة).\n3. اضغط **Book Now** واختر التاريخ والوقت والعنوان.\n4. تابع حالة طلبك من **Customer Portal**.`,
        suggestions,
      };
    }
    if (/(كلمة المرور|نسيت|باسورد)/.test(message)) {
      return {
        reply: `**إعادة تعيين كلمة المرور:**\nاضغط على **Forgot Password?** في صفحة تسجيل الدخول وأدخل بريدك الإلكتروني لإعادة تعيين كلمة المرور بأمان.`,
        suggestions,
      };
    }
    return {
      reply: `مرحباً${user ? ` **${user.fullName}**` : ''}! أنا **مساعد Fixora الذكي**. يمكنني مساعدتك باللغة العربية والإنجليزية والأردية وغيرها:\n• الخدمات المنزلية: السباكة، الكهرباء، التكييف، الدهان، التنظيف، النجارة\n• خطوات الحجز والتسعير المرن\n• الانضمام كمزود خدمة أو استعادة كلمة المرور`,
      suggestions,
    };
  }

  // Roman Urdu fallback
  if (lang === 'roman_urdu') {
    if (/(price|kimat|qeemat|paise|kitna|rate)/.test(q)) {
      return {
        reply: `**Fixora par Flexible Pricing hai:**\nFixed rate lock nahi hota. Customer aur Service Provider kaam ke hisab se direct price decide karte hain. Booking ke waqt aap apna budget bhi likh sakte hain.`,
        suggestions,
      };
    }
    if (/(book|booking|kaise|hire|tareeka|tarika)/.test(q)) {
      return {
        reply: `**Fixora par service book karne ka tarika:**\n1. Sidebar se **Services & Providers** kholein.\n2. Category select karein (Plumbing, Electrical, AC Repair, Painting, Cleaning, Carpentry).\n3. **Book Now** par click karein, date/time/address dalein.\n4. **Customer Portal** mein apni booking track karein.`,
        suggestions,
      };
    }
    if (/(password|bhool|forget|forgot|reset)/.test(q)) {
      return {
        reply: `**Password Reset Karne Ka Tarika:**\nLogin page par **Forgot Password?** link par click karein, apna email likhein, aur new password set kar lein.`,
        suggestions,
      };
    }
    return {
      reply: `Salam${user ? ` **${user.fullName}**` : ''}! Main **Fixora AI Assistant** hoon. Aap mujh se **Urdu, Roman Urdu, English, Arabic** ya kisi bhi language mein sawal pooch sakte hain:\n• Home services (Plumbing, Electrical, AC Repair, Painting, Cleaning, Carpentry)\n• Booking steps aur flexible pricing\n• Provider registration aur password reset help`,
      suggestions,
    };
  }

  // English fallbacks
  const matchedService = SERVICE_GUIDE.find((s) => q.includes(s.key));
  if (matchedService) {
    return {
      reply: `**${matchedService.name}** (Custom Quote)\n${matchedService.desc}\n\nGo to **Services & Providers** in the sidebar and filter by **${matchedService.name}**. You and the provider decide the final price directly when booking.`,
      suggestions,
    };
  }

  if (q.includes('price') || q.includes('cost') || q.includes('rate') || q.includes('pkr') || q.includes('quote')) {
    return {
      reply: `**Flexible Pricing on Fixora:**\nFixora does not lock in fixed prices. Customers and Service Providers agree on the final price directly based on the job scope.\n\nWhen sending a booking request, you can optionally enter your proposed budget, and the provider confirms the agreed amount before completing the work.`,
      suggestions,
    };
  }

  if (q.includes('password') || q.includes('forgot') || q.includes('reset')) {
    return {
      reply: `**Forgot your password?**\nClick **Forgot Password?** right below the password box on your Login page (Customer, Provider, or Admin), enter your email, and follow the verification steps to set a new password.`,
      suggestions,
    };
  }

  if (q.includes('book') || q.includes('hire') || q.includes('how')) {
    return {
      reply: `**How to book a service on Fixora:**\n1. Open **Services & Providers** from the sidebar.\n2. Search or pick a category (Plumbing, Electrical Work, AC Repair, Painting, Cleaning, Carpentry).\n3. Click **Book Now**, select a future date, time slot, address, and payment method.\n4. Track live updates inside your **Customer Portal**.`,
      suggestions,
    };
  }

  if (q.includes('verif') || q.includes('provider') || q.includes('join')) {
    return {
      reply: `To join as a **Service Provider**:\n1. Open the **Provider Portal** from the sidebar and register your account.\n2. Add your services and set your weekly availability.\n3. The **Admin** reviews and approves your verification badge so customers can book with confidence.`,
      suggestions,
    };
  }

  return {
    reply: `Hi${user ? ` **${user.fullName}**` : ''}! I'm the **Fixora AI Assistant** — ask me anything in **English, Urdu (اردو), Roman Urdu, Arabic (العربية)**, or any other language!\n• Find home services (Plumbing, Electrical, AC Repair, Painting, Cleaning, Carpentry, Appliance Installation)\n• Booking steps, flexible pricing & password reset help\n${role === 'customer' ? '• Check your **booking status**' : role === 'provider' ? '• Review your **provider stats & pending jobs**' : ''}`,
    suggestions,
  };
}

// POST /api/assistant (Multilingual AI helper for Guests, Customers, Providers & Admins)
router.post('/', async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ message: 'Please type a question.' });
    }

    const dbConnected = getDbStatus().connected;
    const user = dbConnected ? await resolveUser(req) : null;
    const lang = detectLanguage(message);

    // Admins get the full live MongoDB multilingual assistant
    if (user?.role === 'admin' && dbConnected) {
      const result = await askAdminAssistant(message);
      return res.json({ ...result, role: 'admin', language: lang });
    }

    // Gather personalized context when logged in
    let myBookings = null;
    let providerStats = null;
    let publicServices = [];

    if (dbConnected) {
      if (user?.role === 'customer') {
        myBookings = await Booking.find({ customer: user._id }).sort({ createdAt: -1 }).limit(5).lean();
      } else if (user?.role === 'provider') {
        const [pending, accepted, completed, serviceCount] = await Promise.all([
          Booking.countDocuments({ provider: user._id, status: 'pending' }),
          Booking.countDocuments({ provider: user._id, status: 'accepted' }),
          Booking.countDocuments({ provider: user._id, status: 'completed' }),
          Service.countDocuments({ provider: user._id, status: 'active' }),
        ]);
        providerStats = { pending, accepted, completed, serviceCount };
      }
      publicServices = await Service.find({ status: 'active' })
        .limit(10)
        .select('title category price')
        .lean();
    }

    const role = user?.role || 'guest';

    // Try Gemini AI first so EVERY question in EVERY language gets a rich, intelligent answer
    const aiResult = await callGemini({
      systemPrompt: `Current user role: ${role}${user ? ` (Name: ${user.fullName})` : ' (not logged in)'}.`,
      userMessage: message,
      contextData: {
        role,
        availableCategories: SERVICE_GUIDE.map((s) => `${s.name}: ${s.desc}`),
        sampleLiveServices: publicServices,
        customerRecentBookings: myBookings,
        providerStats,
      },
    });

    if (aiResult?.text) {
      return res.json({
        reply: aiResult.text,
        suggestions: getDefaultSuggestions(lang, role),
        source: `gemini-${aiResult.model}`,
        role,
        language: lang,
      });
    }

    // Multilingual fallback when Gemini API is unavailable
    const fallback = buildLocalMultilingualReply({ message, lang, user, myBookings, providerStats });
    return res.json({
      ...fallback,
      role,
      language: lang,
      source: 'multilingual-local',
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Assistant error.' });
  }
});

module.exports = router;
