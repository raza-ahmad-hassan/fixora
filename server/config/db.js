const mongoose = require('mongoose');

let cachedConnection = null;
let lastDbError = null;

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    lastDbError = 'MONGODB_URI environment variable is not set.';
    console.warn('[DB] MONGODB_URI is not set. Database features will return 503 until configured.');
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    lastDbError = null;
    return true;
  }

  if (cachedConnection) {
    return cachedConnection;
  }

  try {
    cachedConnection = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then(() => {
        lastDbError = null;
        console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
        return true;
      })
      .catch((err) => {
        cachedConnection = null;
        lastDbError = err.message;
        console.error('[DB] MongoDB connection error:', err.message);
        return false;
      });

    return await cachedConnection;
  } catch (err) {
    cachedConnection = null;
    lastDbError = err.message;
    console.error('[DB] MongoDB connection failed:', err.message);
    return false;
  }
}

function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] || 'unknown',
    name: mongoose.connection.name || null,
    error: mongoose.connection.readyState === 1 ? null : lastDbError,
  };
}

module.exports = { connectDB, getDbStatus };
