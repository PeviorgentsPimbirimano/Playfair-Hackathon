# Raspberry Pi Setup Guide

## Hardware Requirements
- Raspberry Pi 4 (recommended) or Pi 3B+
- USB microphone or USB audio interface
- MicroSD card (32GB+)
- Stable internet connection

## Software Installation (Node.js Version)

### 1. Install Raspberry Pi OS
```bash
# Flash Raspberry Pi OS to SD card using Raspberry Pi Imager
# Enable SSH and WiFi during setup
```

### 2. Update System
```bash
sudo apt update && sudo apt upgrade -y
```

### 3. Install Node.js and Audio Dependencies
```bash
# Install Node.js (using NodeSource repository)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install audio libraries
sudo apt install -y ffmpeg libavcodec-extra
sudo apt install -y alsa-utils alsa-tools

# Verify installations
node --version
npm --version
arecord --version
ffmpeg -version
```

### 4. Configure Audio
```bash
# List audio devices
arecord -l

# Test microphone
arecord -d 5 test.wav
aplay test.wav

# If using USB audio, create ~/.asoundrc:
echo "pcm.!default {
    type hw
    card 1
}
ctl.!default {
    type hw
    card 1
}" > ~/.asoundrc
```

### 5. Setup the Node.js Recognition Script
```bash
# Create project directory
mkdir ~/playfair-pi
cd ~/playfair-pi

# Copy files to Pi
scp raspberry-pi-sample.js pi@your-pi-ip:~/playfair-pi/
scp raspberry-pi-package.json pi@your-pi-ip:~/playfair-pi/package.json

# Install dependencies
npm install

# Make script executable
chmod +x raspberry-pi-sample.js

# Test the script
npm start
```

## Configuration

### 1. Update API Settings
Create a `.env` file or set environment variables:
```bash
# Create .env file
echo "API_BASE_URL=https://your-render-app.onrender.com
API_KEY=your-actual-api-key
DEVICE_ID=pi-001" > .env

# Or export environment variables
export API_BASE_URL="https://your-render-app.onrender.com"
export API_KEY="your-actual-api-key"
export DEVICE_ID="pi-001"
```

### 2. Create Systemd Service (Optional)
For automatic startup, create `/etc/systemd/system/playfair-pi.service`:

```ini
[Unit]
Description=PlayFair Music Recognition
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/playfair-pi
ExecStart=/usr/bin/node raspberry-pi-sample.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=API_BASE_URL=https://your-render-app.onrender.com
Environment=API_KEY=your-actual-api-key
Environment=DEVICE_ID=pi-001

[Install]
WantedBy=multi-user.target
```

Enable the service:
```bash
sudo systemctl enable playfair-pi.service
sudo systemctl start playfair-pi.service

# Check status
sudo systemctl status playfair-pi.service

# View logs
sudo journalctl -u playfair-pi.service -f
```

## Usage Modes

### 1. Manual Recognition
```bash
npm start
# Select option 1
# Choose method and duration
```

### 2. Web App Control
```bash
npm start
# Select option 2 to start command server
# Pi will listen on port 8080 for commands from web app
```

### 3. Continuous Monitoring
```bash
npm start
# Select option 3
# Set monitoring interval (e.g., 60 seconds)
# Pi will automatically record and recognize every interval
```

### 4. Direct Server Mode
```bash
# Start server directly with environment variables
API_BASE_URL=https://your-app.onrender.com API_KEY=your-key DEVICE_ID=pi-001 node raspberry-pi-sample.js
```

## API Endpoints (Pi Server)

When running in command server mode, the Pi exposes:

- `POST /record` - Start recording with specified method and duration
- `POST /stop` - Stop current recording
- `GET /status` - Get device status

## Troubleshooting

### Audio Issues
```bash
# Check audio devices
arecord -l
aplay -l

# Test recording with specific device
arecord -D plughw:1,0 -d 5 -f cd test.wav
aplay test.wav

# Check ALSA configuration
cat ~/.asoundrc

# List all PCM devices
aplay -L
```

### Permission Issues
```bash
# Add user to audio group
sudo usermod -a -G audio pi

# Reboot after adding to group
sudo reboot
```

### Network Issues
```bash
# Test API connectivity
curl -X GET https://your-render-app.onrender.com/plays

# Check firewall
sudo ufw status

# Test Pi server locally
curl -X GET http://localhost:8080/status
```

### Node.js Issues
```bash
# Check Node.js version
node --version
npm --version

# Clear npm cache if needed
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check for missing system dependencies
sudo apt install -y build-essential
```

### FFmpeg Issues
```bash
# Install additional codecs
sudo apt install -y ffmpeg libavcodec-extra-full

# Test FFmpeg
ffmpeg -f alsa -i plughw:1,0 -t 5 -y test_ffmpeg.wav
```

## Security Notes

- Change default Pi password
- Use strong API keys
- Consider VPN for remote access
- Regularly update system packages
- Monitor device logs for unusual activity

## Performance Optimization

- Use faster SD card (Class 10 or better)
- Adjust recording quality based on needs
- Implement local caching for offline operation
- Consider using USB 3.0 storage for better I/O
- Use PM2 for process management in production:
  ```bash
  npm install -g pm2
  pm2 start raspberry-pi-sample.js --name playfair-pi
  pm2 startup
  pm2 save
  ```