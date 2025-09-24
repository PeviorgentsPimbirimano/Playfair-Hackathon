const { initializeDatabase, getDatabase, closeDatabase } = require('../database/init');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function seedDatabase() {
  try {
    await initializeDatabase();
    const db = getDatabase();

    console.log('Seeding database...');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    const adminId = uuidv4();
    
    db.run(`
      INSERT OR REPLACE INTO users (id, username, password_hash, role)
      VALUES (?, 'admin', ?, 'admin')
    `, [adminId, adminPassword]);

    // Create sample devices
    const devices = [
      { id: 'pi-001', name: 'Coffee Shop Pi', location: 'Downtown Cafe', apiKey: 'pi-device-key-001' },
      { id: 'pi-002', name: 'Restaurant Pi', location: 'Main Street Bistro', apiKey: 'pi-device-key-002' },
      { id: 'pi-003', name: 'Retail Store Pi', location: 'Shopping Mall', apiKey: 'pi-device-key-003' }
    ];

    for (const device of devices) {
      db.run(`
        INSERT OR REPLACE INTO devices (id, name, location, api_key, status)
        VALUES (?, ?, ?, ?, 'offline')
      `, [device.id, device.name, device.location, device.apiKey]);
    }

    // Create sample plays
    const songs = [
      'Bohemian Rhapsody',
      'Stairway to Heaven', 
      'Hotel California',
      'Sweet Caroline',
      'Don\'t Stop Believin\'',
      'Yesterday',
      'Imagine',
      'Like a Rolling Stone',
      'Billie Jean',
      'Smells Like Teen Spirit'
    ];

    const methods = ['fingerprinting', 'humming'];
    
    // Generate plays for the last 30 days
    for (let i = 0; i < 100; i++) {
      const playId = uuidv4();
      const song = songs[Math.floor(Math.random() * songs.length)];
      const method = methods[Math.floor(Math.random() * methods.length)];
      const score = method === 'fingerprinting' 
        ? 85 + Math.random() * 15  // 85-100 for fingerprinting
        : 70 + Math.random() * 20; // 70-90 for humming
      
      // Random timestamp in the last 30 days
      const daysAgo = Math.floor(Math.random() * 30);
      const hoursAgo = Math.floor(Math.random() * 24);
      const minutesAgo = Math.floor(Math.random() * 60);
      
      const timestamp = new Date();
      timestamp.setDate(timestamp.getDate() - daysAgo);
      timestamp.setHours(timestamp.getHours() - hoursAgo);
      timestamp.setMinutes(timestamp.getMinutes() - minutesAgo);
      
      const deviceId = devices[Math.floor(Math.random() * devices.length)].id;

      db.run(`
        INSERT INTO plays (id, song, score, method, timestamp, device_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [playId, song, score, method, timestamp.toISOString(), deviceId]);
    }

    console.log('Database seeded successfully!');
    console.log('Admin credentials: admin / admin123');
    console.log('Sample API keys:');
    devices.forEach(device => {
      console.log(`  ${device.name}: ${device.apiKey}`);
    });

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await closeDatabase();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };