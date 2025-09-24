const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/init');
const { authenticateApiKey } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validatePlay = [
  body('song').notEmpty().trim().isLength({ min: 1, max: 255 }),
  body('score').isFloat({ min: 0, max: 100 }),
  body('method').isIn(['fingerprinting', 'humming']),
  body('timestamp').optional().isISO8601(),
  body('device_id').optional().trim()
];

const validateQuery = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('song').optional().trim(),
  query('method').optional().isIn(['fingerprinting', 'humming']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('sortBy').optional().isIn(['timestamp', 'score', 'song']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
];

// GET /plays - Fetch plays with filtering, sorting, and pagination
router.get('/', validateQuery, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const db = getDatabase();
  const {
    page = 1,
    limit = 10,
    song,
    method,
    startDate,
    endDate,
    sortBy = 'timestamp',
    sortOrder = 'desc'
  } = req.query;

  const offset = (page - 1) * limit;
  let whereClause = '1=1';
  const params = [];

  // Build WHERE clause
  if (song) {
    whereClause += ' AND song LIKE ?';
    params.push(`%${song}%`);
  }

  if (method) {
    whereClause += ' AND method = ?';
    params.push(method);
  }

  if (startDate) {
    whereClause += ' AND timestamp >= ?';
    params.push(startDate);
  }

  if (endDate) {
    whereClause += ' AND timestamp <= ?';
    params.push(endDate);
  }

  // Build ORDER BY clause
  const orderClause = `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;

  // Get total count
  const countQuery = `SELECT COUNT(*) as total FROM plays WHERE ${whereClause}`;
  
  db.get(countQuery, params, (err, countResult) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    const total = countResult.total;
    const totalPages = Math.ceil(total / limit);

    // Get plays
    const playsQuery = `
      SELECT id, song, score, method, timestamp, device_id, created_at
      FROM plays 
      WHERE ${whereClause} 
      ${orderClause} 
      LIMIT ? OFFSET ?
    `;

    db.all(playsQuery, [...params, limit, offset], (err, plays) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        plays,
        total,
        page: parseInt(page),
        totalPages,
        limit: parseInt(limit)
      });
    });
  });
});

// POST /upload - Create new play (requires API key)
router.post('/upload', authenticateApiKey, validatePlay, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const db = getDatabase();
  const { song, score, method, timestamp, device_id } = req.body;
  const id = uuidv4();
  const playTimestamp = timestamp || new Date().toISOString();

  const query = `
    INSERT INTO plays (id, song, score, method, timestamp, device_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.run(query, [id, song, score, method, playTimestamp, device_id], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Failed to create play' });
    }

    // Update device status if device_id provided
    if (device_id) {
      const updateDeviceQuery = `
        UPDATE devices 
        SET last_seen = CURRENT_TIMESTAMP, status = 'online'
        WHERE id = ?
      `;
      db.run(updateDeviceQuery, [device_id]);
    }

    res.status(201).json({
      id,
      song,
      score,
      method,
      timestamp: playTimestamp,
      device_id
    });
  });
});

// POST /plays (alternative endpoint)
router.post('/', authenticateApiKey, validatePlay, (req, res) => {
  // Redirect to upload endpoint
  req.url = '/upload';
  router.handle(req, res);
});

// GET /plays/:id - Get specific play
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  const query = 'SELECT * FROM plays WHERE id = ?';
  
  db.get(query, [id], (err, play) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (!play) {
      return res.status(404).json({ error: 'Play not found' });
    }

    res.json(play);
  });
});

// DELETE /plays/:id - Delete play (admin only)
router.delete('/:id', authenticateApiKey, (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  const query = 'DELETE FROM plays WHERE id = ?';
  
  db.run(query, [id], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Play not found' });
    }

    res.json({ message: 'Play deleted successfully' });
  });
});

module.exports = router;