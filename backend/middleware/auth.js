const jwt = require('jsonwebtoken');
const { getDatabase } = require('../database/init');

// Authenticate JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Authenticate API key (for Pi devices)
const authenticateApiKey = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const apiKey = authHeader && authHeader.replace('Bearer ', '');

  if (!apiKey) {
    return res.status(401).json({ error: 'API key required' });
  }

  // Check if it's a valid device API key
  const db = getDatabase();
  db.get('SELECT id, name FROM devices WHERE api_key = ?', [apiKey], (err, device) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (device) {
      req.device = device;
      return next();
    }

    // Check against environment API keys (fallback)
    const validApiKeys = [
      process.env.API_KEY_1,
      process.env.API_KEY_2,
      process.env.API_KEY_3,
      'demo-api-key' // For testing
    ].filter(Boolean);

    if (validApiKeys.includes(apiKey)) {
      req.device = { id: 'unknown', name: 'Legacy Device' };
      return next();
    }

    res.status(401).json({ error: 'Invalid API key' });
  });
};

// Require admin role
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

module.exports = {
  authenticateToken,
  authenticateApiKey,
  requireAdmin
};