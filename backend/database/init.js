const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DATABASE_URL || path.join(__dirname, 'playfair.db');

// Ensure database directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH);

const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Create plays table
      db.run(`
        CREATE TABLE IF NOT EXISTS plays (
          id TEXT PRIMARY KEY,
          song TEXT NOT NULL,
          score REAL NOT NULL,
          method TEXT NOT NULL CHECK (method IN ('fingerprinting', 'humming')),
          timestamp TEXT NOT NULL,
          device_id TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create devices table
      db.run(`
        CREATE TABLE IF NOT EXISTS devices (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          location TEXT,
          status TEXT DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'recording')),
          last_seen TEXT DEFAULT CURRENT_TIMESTAMP,
          api_key TEXT UNIQUE,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create indexes for better performance
      db.run(`CREATE INDEX IF NOT EXISTS idx_plays_timestamp ON plays(timestamp)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_plays_song ON plays(song)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_plays_method ON plays(method)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_plays_device_id ON plays(device_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status)`);

      console.log('Database tables created successfully');
      resolve();
    });

    db.on('error', (err) => {
      console.error('Database error:', err);
      reject(err);
    });
  });
};

const getDatabase = () => db;

const closeDatabase = () => {
  return new Promise((resolve) => {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed');
      }
      resolve();
    });
  });
};

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase
};