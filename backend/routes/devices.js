const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/init');
const { authenticateApiKey } = require('../middleware/auth');

const router = express.Router();

// GET /devices - Get all devices
router.get('/', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT id, name, location, status, last_seen, created_at
    FROM devices 
    ORDER BY name ASC
  `;

  db.all(query, (err, devices) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(devices);
  });
});

// POST /devices - Create new device
router.post('/', [
  body('name').notEmpty().trim().isLength({ min: 1, max: 100 }),
  body('location').optional().trim().isLength({ max: 255 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const db = getDatabase();
  const { name, location } = req.body;
  const id = uuidv4();
  const apiKey = `pi-${uuidv4()}`;

  const query = `
    INSERT INTO devices (id, name, location, api_key, status)
    VALUES (?, ?, ?, ?, 'offline')
  `;

  db.run(query, [id, name, location || null, apiKey], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Failed to create device' });
    }

    res.status(201).json({
      id,
      name,
      location,
      apiKey,
      status: 'offline'
    });
  });
});

// PUT /devices/:id/status - Update device status
router.put('/:id/status', authenticateApiKey, [
  body('status').isIn(['online', 'offline', 'recording'])
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const db = getDatabase();
  const { id } = req.params;
  const { status } = req.body;

  const query = `
    UPDATE devices 
    SET status = ?, last_seen = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(query, [status, id], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Device not found' });
    }

    res.json({ message: 'Device status updated successfully' });
  });
});

// GET /devices/:id/stats - Get device statistics
router.get('/:id/stats', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;
  const days = parseInt(req.query.days) || 7;

  const queries = {
    totalPlays: `
      SELECT COUNT(*) as count 
      FROM plays 
      WHERE device_id = ? AND timestamp >= datetime('now', '-${days} days')
    `,
    avgScore: `
      SELECT AVG(score) as avg 
      FROM plays 
      WHERE device_id = ? AND timestamp >= datetime('now', '-${days} days')
    `,
    methodBreakdown: `
      SELECT method, COUNT(*) as count 
      FROM plays 
      WHERE device_id = ? AND timestamp >= datetime('now', '-${days} days')
      GROUP BY method
    `
  };

  Promise.all([
    new Promise((resolve, reject) => {
      db.get(queries.totalPlays, [id], (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    }),
    new Promise((resolve, reject) => {
      db.get(queries.avgScore, [id], (err, result) => {
        if (err) reject(err);
        else resolve(result.avg || 0);
      });
    }),
    new Promise((resolve, reject) => {
      db.all(queries.methodBreakdown, [id], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    })
  ]).then(([totalPlays, avgScore, methodBreakdown]) => {
    res.json({
      deviceId: id,
      period: `${days} days`,
      totalPlays,
      avgScore: Math.round(avgScore * 10) / 10,
      methodBreakdown
    });
  }).catch(err => {
    console.error('Device stats error:', err);
    res.status(500).json({ error: 'Failed to fetch device statistics' });
  });
});

// DELETE /devices/:id - Delete device
router.delete('/:id', authenticateApiKey, (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  // First check if device has any plays
  db.get('SELECT COUNT(*) as count FROM plays WHERE device_id = ?', [id], (err, result) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (result.count > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete device with existing plays. Archive it instead.' 
      });
    }

    // Delete device
    db.run('DELETE FROM devices WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Device not found' });
      }

      res.json({ message: 'Device deleted successfully' });
    });
  });
});

module.exports = router;