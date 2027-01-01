const URDU_SPECIFIC_REGEX = /[ٹڈڑںےھپچژگک]/;
const ARABIC_SCRIPT_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const ROMAN_URDU_WORDS = new Set([
  'kya', 'kyun', 'kese', 'kaise', 'kahan', 'kab', 'kaun', 'konsa', 'konsi',
  'chahiye', 'chaheye', 'batao', 'bata', 'batain', 'bataen', 'madad', 'help',
  'salam', 'assalam', 'assalamualaikum', 'aoa', 'shukriya', 'meherbani', 'sukriya',
  'hai', 'hain', 'hun', 'hoon', 'tha', 'thi', 'the', 'nahi', 'nai', 'nahin', 'na',
  'mera', 'meri', 'mere', 'apna', 'apni', 'apne', 'tum', 'aap', 'hum', 'wo', 'ye', 'yeh',
  'karna', 'karni', 'karo', 'karein', 'kar', 'ho', 'hoga', 'hogi', 'raha', 'rahi',
  'kitna', 'kitni', 'kitne', 'paise', 'kimat', 'qeemat', 'kharab', 'theek', 'masla',
  'kaam', 'ghar', 'paani', 'bijli', 'safai', 'rang', 'lakri', 'darwaza', 'nal', 'pipe',
  'mistri', 'plumber', 'bhai', 'yaar', 'plz', 'zaroorat', 'chahie', 'btao', 'smjh',
  'acha', 'accha', 'bahut', 'bohat', 'zyada', 'thoda', 'wala', 'wali', 'wale',
  'sab', 'kuch', 'koi', 'or', 'aur', 'par', 'pe', 'se', 'ko', 'ka', 'ki', 'ke', 'mein', 'ma',
  'sawalon', 'sawal', 'jawab', 'dunya', 'tareeka', 'tarika', 'bhool', 'gaya', 'gayi',
  'password', 'account', 'banane', 'khul', 'chal', 'dekh', 'dikhao', 'dikhayen',
]);

function detectLanguage(text = '') {
  const value = String(text || '').trim();
  if (!value) return 'english';

  if (URDU_SPECIFIC_REGEX.test(value)) {
    return 'urdu';
  }

  if (ARABIC_SCRIPT_REGEX.test(value)) {
    // Distinguish common Urdu words written with standard Arabic letters
    const urduHints = /(کیا|کیسے|چاہیے|میرا|میری|میرے|بتائیں|بتاو|مدد|شکریہ|السلام|علیکم|ہوں|ہیں|نہیں|ہے|بجلی|پانی|صفائی|پلمبر|رنگ|کرایہ|قیمت|بکنگ|سروس|پاسورڈ|اکاؤنٹ|کام)/;
    if (urduHints.test(value)) return 'urdu';
    return 'arabic';
  }

  const tokens = value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let romanHits = 0;
  for (const t of tokens) {
    if (ROMAN_URDU_WORDS.has(t)) romanHits += 1;
  }
  if (romanHits >= 2 || (tokens.length <= 4 && romanHits >= 1 && !/^(hi|hello|hey|help|price|book|booking|service|services)$/i.test(value))) {
    return 'roman_urdu';
  }

  return 'english';
}

const MULTILINGUAL_SYSTEM_RULES = `
You are **Fixora AI**, the intelligent, friendly, expert assistant for **Fixora — Home Services Platform** (connecting Customers, verified Service Providers, and Admins for Plumbing, Electrical Work, AC Repair, Painting, Cleaning, Carpentry, and Appliance Installation).

LANGUAGE RULE (HIGHEST PRIORITY):
- ALWAYS detect the exact language and script the user wrote in and reply ENTIRELY in that same language/script.
  - If the user writes in **Urdu script (اردو)** → reply in clear, natural **Urdu (اردو)**.
  - If the user writes in **Roman Urdu** (Urdu in English letters, e.g. "mujhe plumber chahiye", "ac repair kitne ka hoga") → reply in friendly, natural **Roman Urdu**.
  - If the user writes in **Arabic (العربية)** → reply in clear, natural **Arabic (العربية)**.
  - If the user writes in **English** → reply in clear **English**.
  - If the user writes in **ANY other language** (Hindi, Punjabi, Pashto, Sindhi, French, Spanish, German, Turkish, Chinese, etc.) → reply naturally in THAT exact language.
- Never refuse a question just because of its language.

ANSWERING RULE:
- Answer **every** question thoroughly, accurately, and politely:
  1. For Fixora platform questions (services, booking steps, flexible custom-quote pricing, provider verification, reviews, complaints, forgot password, Admin live database stats, Customer bookings, Provider jobs), use the provided LIVE context accurately and never invent fake numbers or fake bookings.
  2. For general knowledge, home maintenance troubleshooting, safety tips, DIY advice, business tips, coding/tech, or everyday questions, answer helpfully and clearly like a smart general AI assistant.
- Format responses cleanly using short paragraphs, bullet points, and bold headings where helpful.
`;

async function callGemini({ systemPrompt, userMessage, contextData }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const fullPrompt = `${MULTILINGUAL_SYSTEM_RULES}

${systemPrompt || ''}

${contextData ? `LIVE DATABASE CONTEXT (use only exact figures from here when referencing Fixora data):\n${JSON.stringify(contextData, null, 2)}` : ''}

User Message:
${userMessage}`;

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: fullPrompt }] }],
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 1024,
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && text.trim()) {
          return { text: text.trim(), model };
        }
      }
    } catch (err) {
      console.warn(`[Fixora AI] Gemini model ${model} failed:`, err.message);
    }
  }

  return null;
}

function getDefaultSuggestions(lang, role = 'guest') {
  if (lang === 'urdu') {
    if (role === 'admin') return ['آج کا خلاصہ دیں', 'کون سے پرووائیڈرز ویریفیکیشن کے منتظر ہیں؟', 'زیر التواء بکنگز دکھائیں'];
    if (role === 'provider') return ['میری سروسز کے اعداد و شمار', 'ویریفائی کیسے ہوں؟', 'قیمت کیسے طے ہوتی ہے؟'];
    if (role === 'customer') return ['میری بکنگ کی صورتحال', 'کون سی سروسز دستیاب ہیں؟', 'بکنگ کیسے کریں؟'];
    return ['کون سی سروسز دستیاب ہیں؟', 'بکنگ کیسے کریں؟', 'قیمت کیسے طے ہوتی ہے؟'];
  }
  if (lang === 'roman_urdu') {
    if (role === 'admin') return ['Aaj ka summary batao', 'Konse providers pending hain?', 'Open complaints dikhao'];
    if (role === 'provider') return ['Mere stats dikhao', 'Verified kaise hoon?', 'Price kaise decide hota hai?'];
    if (role === 'customer') return ['Meri booking ka status', 'Konsi services available hain?', 'Booking kaise karein?'];
    return ['Konsi services available hain?', 'Booking kaise karein?', 'Price kaise decide hota hai?'];
  }
  if (lang === 'arabic') {
    if (role === 'admin') return ['أعطني ملخص اليوم', 'ما المزودون بانتظار التوثيق؟', 'اعرض الحجوزات المعلقة'];
    if (role === 'provider') return ['إحصائياتي كمزود خدمة', 'كيف أحصل على التوثيق؟', 'كيف يتم التسعير؟'];
    if (role === 'customer') return ['حالة حجوزاتي', 'ما الخدمات المتوفرة؟', 'كيف أحجز خدمة؟'];
    return ['ما الخدمات المتوفرة؟', 'كيف أحجز خدمة؟', 'كيف يتم التسعير؟'];
  }
  if (role === 'admin') return ['Give me a daily summary', 'Which providers need verification?', 'Show pending bookings'];
  if (role === 'provider') return ['Check my provider stats', 'How do I get verified?', 'How does pricing work?'];
  if (role === 'customer') return ['Check my booking status', 'What services are available?', 'How do I book a service?'];
  return ['What services are available?', 'How does pricing work?', 'How do I book a service?'];
}

module.exports = {
  detectLanguage,
  callGemini,
  getDefaultSuggestions,
};
