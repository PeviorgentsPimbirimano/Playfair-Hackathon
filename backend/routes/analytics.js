const express = require('express');
const { getDatabase } = require('../database/init');
const { startOfDay, format, subDays } = require('date-fns');

const router = express.Router();

// GET /analytics/summary - Get overall statistics
router.get('/summary', (req, res) => {
  const db = getDatabase();
  
  const queries = {
    totalPlays: 'SELECT COUNT(*) as count FROM plays',
    avgScore: 'SELECT AVG(score) as avg FROM plays',
    topMethod: `
      SELECT method, COUNT(*) as count 
      FROM plays 
      GROUP BY method 
      ORDER BY count DESC 
      LIMIT 1
    `,
    recentPlays: `
      SELECT COUNT(*) as count 
      FROM plays 
      WHERE timestamp >= datetime('now', '-24 hours')
    `
  };

  Promise.all([
    new Promise((resolve, reject) => {
      db.get(queries.totalPlays, (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    }),
    new Promise((resolve, reject) => {
      db.get(queries.avgScore, (err, result) => {
        if (err) reject(err);
        else resolve(result.avg || 0);
      });
    }),
    new Promise((resolve, reject) => {
      db.get(queries.topMethod, (err, result) => {
        if (err) reject(err);
        else resolve(result ? result.method : 'N/A');
      });
    }),
    new Promise((resolve, reject) => {
      db.get(queries.recentPlays, (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    })
  ]).then(([totalPlays, avgScore, topMethod, recentPlays]) => {
    res.json({
      totalPlays,
      avgScore: Math.round(avgScore * 10) / 10,
      topMethod,
      recentPlays
    });
  }).catch(err => {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  });
});

// GET /analytics/plays-per-day - Get plays per day for the last 30 days
router.get('/plays-per-day', (req, res) => {
  const db = getDatabase();
  const days = parseInt(req.query.days) || 30;
  
  const query = `
    SELECT 
      DATE(timestamp) as date,
      COUNT(*) as plays
    FROM plays 
    WHERE timestamp >= datetime('now', '-${days} days')
    GROUP BY DATE(timestamp)
    ORDER BY date ASC
  `;

  db.all(query, (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    // Fill in missing dates with 0 plays
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const found = results.find(r => r.date === date);
      data.push({
        date: format(subDays(new Date(), i), 'MMM dd'),
        plays: found ? found.plays : 0
      });
    }

    res.json(data);
  });
});

// GET /analytics/top-songs - Get top played songs
router.get('/top-songs', (req, res) => {
  const db = getDatabase();
  const limit = parseInt(req.query.limit) || 10;
  const days = parseInt(req.query.days) || 30;

  const query = `
    SELECT 
      song,
      COUNT(*) as plays,
      AVG(score) as avg_score
    FROM plays 
    WHERE timestamp >= datetime('now', '-${days} days')
    GROUP BY song 
    ORDER BY plays DESC 
    LIMIT ?
  `;

  db.all(query, [limit], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    const data = results.map(row => ({
      song: row.song,
      plays: row.plays,
      avgScore: Math.round(row.avg_score * 10) / 10
    }));

    res.json(data);
  });
});

// GET /analytics/method-breakdown - Get breakdown by recognition method
router.get('/method-breakdown', (req, res) => {
  const db = getDatabase();
  const days = parseInt(req.query.days) || 30;

  const query = `
    SELECT 
      method,
      COUNT(*) as count,
      AVG(score) as avg_score
    FROM plays 
    WHERE timestamp >= datetime('now', '-${days} days')
    GROUP BY method
  `;

  db.all(query, (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    const data = results.map(row => ({
      method: row.method === 'fingerprinting' ? 'Fingerprinting' : 'Humming',
      count: row.count,
      avgScore: Math.round(row.avg_score * 10) / 10
    }));

    res.json(data);
  });
});

// GET /analytics/hourly-distribution - Get plays by hour of day
router.get('/hourly-distribution', (req, res) => {
  const db = getDatabase();
  const days = parseInt(req.query.days) || 7;

  const query = `
    SELECT 
      CAST(strftime('%H', timestamp) AS INTEGER) as hour,
      COUNT(*) as plays
    FROM plays 
    WHERE timestamp >= datetime('now', '-${days} days')
    GROUP BY hour
    ORDER BY hour
  `;

  db.all(query, (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    // Fill in missing hours with 0 plays
    const data = [];
    for (let hour = 0; hour < 24; hour++) {
      const found = results.find(r => r.hour === hour);
      data.push({
        hour: `${hour.toString().padStart(2, '0')}:00`,
        plays: found ? found.plays : 0
      });
    }

    res.json(data);
  });
});

module.exports = router;