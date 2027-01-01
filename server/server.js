require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { connectDB, getDbStatus } = require('./config/db');
const { requireDb } = require('./middleware/auth');
const { securityHeaders, createRateLimiter } = require('./middleware/security');

const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/categories');
const serviceRoutes = require('./routes/services');
const providerRoutes = require('./routes/providers');
const bookingRoutes = require('./routes/bookings');
const reviewRoutes = require('./routes/reviews');
const complaintRoutes = require('./routes/complaints');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');
const assistantRoutes = require('./routes/assistant');

const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many login or registration attempts. Please try again shortly.',
});

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'] : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

// Ensure MongoDB connects in serverless environments (e.g. Vercel)
app.use('/api', async (req, res, next) => {
  if (!getDbStatus().connected) {
    await connectDB();
  }
  next();
});

// Health check (always responds even before DB is configured)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Fixora API',
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes (require MongoDB connection)
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', requireDb, authRoutes);
app.use('/api/categories', requireDb, categoryRoutes);
app.use('/api/services', requireDb, serviceRoutes);
app.use('/api/providers', requireDb, providerRoutes);
app.use('/api/bookings', requireDb, bookingRoutes);
app.use('/api/reviews', requireDb, reviewRoutes);
app.use('/api/complaints', requireDb, complaintRoutes);
app.use('/api/notifications', requireDb, notificationRoutes);
app.use('/api/admin', requireDb, adminRoutes);
app.use('/api/assistant', assistantRoutes);

// Serve built React app in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ message: 'API route not found.' });
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB().finally(() => {
    app.listen(PORT, () => {
      console.log(`[Fixora Server] Running at http://localhost:${PORT}`);
    });
  });
}

module.exports = app;
