# PlayFair Backend API

A Node.js/Express backend for the PlayFair music royalty tracking system.

## Features

- **RESTful API** for plays, devices, analytics, and authentication
- **SQLite database** with automatic migrations
- **JWT authentication** for web users
- **API key authentication** for Raspberry Pi devices
- **Real-time analytics** and reporting
- **Rate limiting** and security middleware
- **Comprehensive error handling**

## Quick Start

### 1. Installation
```bash
cd backend
npm install
```

### 2. Environment Setup
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Database Setup
```bash
# Initialize database and create tables
npm run migrate

# Seed with sample data (optional)
npm run seed
```

### 4. Start Server
```bash
# Development
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:3001`

## API Endpoints

### Health Check
- `GET /health` - Server health status

### Plays
- `GET /plays` - List plays with filtering, sorting, pagination
- `POST /upload` - Create new play (requires API key)
- `GET /plays/:id` - Get specific play
- `DELETE /plays/:id` - Delete play (requires API key)

### Analytics
- `GET /analytics/summary` - Overall statistics
- `GET /analytics/plays-per-day` - Daily play counts
- `GET /analytics/top-songs` - Most played songs
- `GET /analytics/method-breakdown` - Recognition method stats
- `GET /analytics/hourly-distribution` - Plays by hour

### Devices
- `GET /devices` - List all devices
- `POST /devices` - Create new device
- `PUT /devices/:id/status` - Update device status
- `GET /devices/:id/stats` - Device statistics
- `DELETE /devices/:id` - Delete device

### Authentication
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/verify` - Verify JWT token

## Query Parameters

### GET /plays
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `song` - Filter by song name (partial match)
- `method` - Filter by method (`fingerprinting` or `humming`)
- `startDate` - Filter by start date (ISO 8601)
- `endDate` - Filter by end date (ISO 8601)
- `sortBy` - Sort field (`timestamp`, `score`, `song`)
- `sortOrder` - Sort order (`asc` or `desc`)

Example:
```
GET /plays?song=bohemian&method=fingerprinting&sortBy=score&sortOrder=desc&page=1&limit=20
```

## Authentication

### API Keys (for Pi devices)
Include in Authorization header:
```
Authorization: Bearer your-api-key-here
```

### JWT Tokens (for web users)
Include in Authorization header:
```
Authorization: Bearer your-jwt-token-here
```

## Sample Requests

### Upload a Play
```bash
curl -X POST http://localhost:3001/upload \
  -H "Authorization: Bearer pi-device-key-001" \
  -H "Content-Type: application/json" \
  -d '{
    "song": "Bohemian Rhapsody",
    "score": 95.5,
    "method": "fingerprinting",
    "device_id": "pi-001"
  }'
```

### Get Plays with Filtering
```bash
curl "http://localhost:3001/plays?song=bohemian&method=fingerprinting&page=1&limit=10"
```

### Login
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

## Database Schema

### plays
- `id` - Unique identifier
- `song` - Song title
- `score` - Recognition confidence (0-100)
- `method` - Recognition method (`fingerprinting` or `humming`)
- `timestamp` - When the play occurred
- `device_id` - Which device detected the play
- `created_at` - Record creation time
- `updated_at` - Record update time

### devices
- `id` - Unique identifier
- `name` - Device name
- `location` - Device location
- `status` - Current status (`online`, `offline`, `recording`)
- `last_seen` - Last activity timestamp
- `api_key` - Authentication key
- `created_at` - Record creation time
- `updated_at` - Record update time

### users
- `id` - Unique identifier
- `username` - Login username
- `password_hash` - Hashed password
- `role` - User role (`admin` or `user`)
- `created_at` - Record creation time
- `updated_at` - Record update time

## Environment Variables

```env
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:5173
DATABASE_URL=./database/playfair.db
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h
API_KEY_1=pi-device-key-001
API_KEY_2=pi-device-key-002
API_KEY_3=pi-device-key-003
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

## Deployment

### Render.com
1. Connect your GitHub repository
2. Set environment variables in Render dashboard
3. Deploy with build command: `npm install`
4. Start command: `npm start`

### Other Platforms
The app is compatible with any Node.js hosting platform:
- Heroku
- Railway
- DigitalOcean App Platform
- AWS Elastic Beanstalk

## Development

### Scripts
- `npm run dev` - Start with nodemon (auto-restart)
- `npm run migrate` - Initialize database
- `npm run seed` - Add sample data
- `npm test` - Run tests

### Adding New Features
1. Create route files in `/routes`
2. Add middleware in `/middleware`
3. Update database schema in `/database/init.js`
4. Add validation using express-validator
5. Update documentation

## Security Features

- **Helmet.js** - Security headers
- **Rate limiting** - Prevent abuse
- **Input validation** - Sanitize requests
- **JWT tokens** - Secure authentication
- **API key validation** - Device authentication
- **CORS configuration** - Cross-origin protection
- **Password hashing** - bcrypt with salt rounds

## Monitoring

### Health Check
```bash
curl http://localhost:3001/health
```

### Logs
The server logs all requests using Morgan middleware. In production, consider using a proper logging service.

## Troubleshooting

### Database Issues
```bash
# Reset database
rm backend/database/playfair.db
npm run migrate
npm run seed
```

### Permission Errors
```bash
# Ensure database directory is writable
chmod 755 backend/database/
```

### Port Conflicts
Change the PORT environment variable or update your .env file.