#!/usr/bin/env node
/**
 * PlayFair Music Recognition - Raspberry Pi Node.js Implementation
 * This script demonstrates how a Pi can listen for music and recognize songs using JavaScript
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const { spawn, exec } = require('child_process');
const crypto = require('crypto');

class MusicRecognitionPi {
    constructor(apiBaseUrl, apiKey, deviceId) {
        this.apiBaseUrl = apiBaseUrl;
        this.apiKey = apiKey;
        this.deviceId = deviceId;
        this.isRecording = false;
        this.recordingProcess = null;
        
        // Audio settings
        this.sampleRate = 44100;
        this.channels = 1;
        this.duration = 30; // seconds
    }

    /**
     * Start HTTP server to receive commands from web app
     */
    startListeningServer() {
        const server = http.createServer((req, res) => {
            // Enable CORS
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
            
            if (req.method === 'OPTIONS') {
                res.writeHead(200);
                res.end();
                return;
            }

            if (req.method === 'POST' && req.url === '/record') {
                let body = '';
                req.on('data', chunk => {
                    body += chunk.toString();
                });
                
                req.on('end', () => {
                    try {
                        const data = JSON.parse(body);
                        const method = data.method || 'fingerprinting';
                        const duration = data.duration || 30;
                        
                        // Start recording in background
                        this.recordAndRecognize(method, duration)
                            .then(() => console.log('Recording completed'))
                            .catch(err => console.error('Recording failed:', err));
                        
                        res.writeHead(200, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ status: 'recording_started' }));
                    } catch (error) {
                        res.writeHead(400, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: 'Invalid JSON' }));
                    }
                });
            }
            else if (req.method === 'POST' && req.url === '/stop') {
                this.stopRecording();
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'stopped' }));
            }
            else if (req.method === 'GET' && req.url === '/status') {
                const status = {
                    device_id: this.deviceId,
                    is_recording: this.isRecording,
                    status: this.isRecording ? 'recording' : 'online',
                    last_seen: new Date().toISOString()
                };
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(status));
            }
            else {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Not found' }));
            }
        });

        const PORT = 8080;
        server.listen(PORT, '0.0.0.0', () => {
            console.log(`Pi listening for commands on port ${PORT}...`);
            console.log(`Device ID: ${this.deviceId}`);
            console.log('Endpoints:');
            console.log('  POST /record - Start recording');
            console.log('  POST /stop - Stop recording');
            console.log('  GET /status - Get device status');
        });
    }

    /**
     * Record audio using arecord (ALSA)
     */
    async recordAudio(duration = 30) {
        return new Promise((resolve, reject) => {
            const timestamp = Date.now();
            const filename = `temp_recording_${timestamp}.wav`;
            
            console.log(`Recording for ${duration} seconds...`);
            
            // Use arecord to capture audio
            const args = [
                '-D', 'plughw:1,0', // Use USB audio device (adjust as needed)
                '-f', 'cd',         // CD quality (16-bit, 44.1kHz, stereo)
                '-t', 'wav',        // WAV format
                '-d', duration.toString(), // Duration
                filename
            ];
            
            this.recordingProcess = spawn('arecord', args);
            this.isRecording = true;
            
            this.recordingProcess.on('close', (code) => {
                this.isRecording = false;
                this.recordingProcess = null;
                
                if (code === 0) {
                    console.log(`Recording saved as ${filename}`);
                    resolve(filename);
                } else {
                    reject(new Error(`Recording failed with code ${code}`));
                }
            });
            
            this.recordingProcess.on('error', (error) => {
                this.isRecording = false;
                this.recordingProcess = null;
                reject(error);
            });
        });
    }

    /**
     * Create simple audio fingerprint using FFmpeg
     */
    async createAudioFingerprint(audioFile) {
        return new Promise((resolve, reject) => {
            // Extract audio features using FFmpeg
            const args = [
                '-i', audioFile,
                '-af', 'aresample=8000', // Downsample for faster processing
                '-f', 'f64le',           // Raw audio data
                '-'
            ];
            
            const ffmpeg = spawn('ffmpeg', args);
            let audioData = Buffer.alloc(0);
            
            ffmpeg.stdout.on('data', (chunk) => {
                audioData = Buffer.concat([audioData, chunk]);
            });
            
            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    // Create hash from audio data
                    const hash = crypto.createHash('md5');
                    hash.update(audioData);
                    const fingerprint = hash.digest('hex');
                    resolve(fingerprint);
                } else {
                    reject(new Error(`FFmpeg failed with code ${code}`));
                }
            });
            
            ffmpeg.on('error', reject);
        });
    }

    /**
     * Analyze hummed melody (simplified version)
     */
    async recognizeHumming(audioFile) {
        try {
            // In a real implementation, this would use audio analysis libraries
            // For demo purposes, we'll simulate based on file characteristics
            const stats = fs.statSync(audioFile);
            const fileSize = stats.size;
            
            // Mock recognition based on file size patterns
            if (fileSize > 100000 && fileSize < 500000) {
                return { song: "Bohemian Rhapsody", score: 87.5 };
            } else if (fileSize > 50000 && fileSize < 200000) {
                return { song: "Yesterday", score: 82.3 };
            } else if (fileSize > 200000) {
                return { song: "Stairway to Heaven", score: 79.8 };
            } else {
                return { song: "Unknown Song", score: 45.0 };
            }
        } catch (error) {
            console.error('Error recognizing humming:', error);
            return { song: null, score: 0 };
        }
    }

    /**
     * Recognize song using specified method
     */
    async recognizeSong(audioFile, method = 'fingerprinting') {
        try {
            if (method === 'fingerprinting') {
                // Create fingerprint and mock database lookup
                const fingerprint = await this.createAudioFingerprint(audioFile);
                
                // Mock database of songs (in real implementation, query actual database)
                const mockSongs = [
                    { song: "Bohemian Rhapsody", score: 95.2 },
                    { song: "Stairway to Heaven", score: 91.8 },
                    { song: "Hotel California", score: 89.4 },
                    { song: "Sweet Caroline", score: 87.1 },
                    { song: "Don't Stop Believin'", score: 93.7 },
                    { song: "Yesterday", score: 85.9 },
                    { song: "Imagine", score: 91.3 },
                    { song: "Like a Rolling Stone", score: 88.6 }
                ];
                
                // Simulate fingerprint matching (use hash to pick consistent result)
                const hashNum = parseInt(fingerprint.substring(0, 8), 16);
                const selectedSong = mockSongs[hashNum % mockSongs.length];
                
                return selectedSong;
            } 
            else if (method === 'humming') {
                return await this.recognizeHumming(audioFile);
            }
            
            return { song: null, score: 0 };
        } catch (error) {
            console.error('Error recognizing song:', error);
            return { song: null, score: 0 };
        }
    }

    /**
     * Upload play data to backend API
     */
    async uploadPlayData(song, score, method, timestamp) {
        return new Promise((resolve, reject) => {
            const data = JSON.stringify({
                song,
                score,
                method,
                timestamp,
                device_id: this.deviceId
            });
            
            const url = new URL('/upload', this.apiBaseUrl);
            const options = {
                hostname: url.hostname,
                port: url.port || (url.protocol === 'https:' ? 443 : 80),
                path: url.pathname,
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(data)
                }
            };
            
            const client = url.protocol === 'https:' ? https : http;
            const req = client.request(options, (res) => {
                let responseData = '';
                
                res.on('data', (chunk) => {
                    responseData += chunk;
                });
                
                res.on('end', () => {
                    if (res.statusCode === 200) {
                        console.log(`Successfully uploaded play data for: ${song}`);
                        resolve(true);
                    } else {
                        console.log(`Failed to upload: ${res.statusCode}`);
                        resolve(false);
                    }
                });
            });
            
            req.on('error', (error) => {
                console.error('Error uploading data:', error);
                resolve(false); // Don't reject, just return false
            });
            
            req.setTimeout(10000, () => {
                req.destroy();
                console.error('Upload request timed out');
                resolve(false);
            });
            
            req.write(data);
            req.end();
        });
    }

    /**
     * Complete workflow: record, recognize, and upload
     */
    async recordAndRecognize(method = 'fingerprinting', duration = 30) {
        try {
            console.log(`Starting ${method} recognition for ${duration} seconds...`);
            
            // Record audio
            const audioFile = await this.recordAudio(duration);
            
            // Recognize song
            const result = await this.recognizeSong(audioFile, method);
            const { song, score } = result;
            
            if (song && score > 50) { // Only upload if confidence > 50%
                const timestamp = new Date().toISOString();
                
                console.log(`Recognized: ${song} (${score.toFixed(1)}% confidence)`);
                
                // Upload to backend
                const success = await this.uploadPlayData(song, score, method, timestamp);
                
                if (success) {
                    console.log('Play data uploaded successfully!');
                } else {
                    console.log('Failed to upload play data');
                }
            } else {
                console.log('No song recognized with sufficient confidence');
            }
            
            // Clean up temp file
            if (fs.existsSync(audioFile)) {
                fs.unlinkSync(audioFile);
            }
            
        } catch (error) {
            console.error('Error in recognition workflow:', error);
        } finally {
            this.isRecording = false;
            this.recordingProcess = null;
        }
    }

    /**
     * Stop current recording
     */
    stopRecording() {
        if (this.recordingProcess) {
            this.recordingProcess.kill('SIGTERM');
            this.recordingProcess = null;
        }
        this.isRecording = false;
        console.log('Recording stopped');
    }

    /**
     * Continuously monitor and recognize music
     */
    async continuousMonitoring(interval = 60) {
        console.log(`Starting continuous monitoring (every ${interval} seconds)...`);
        
        const monitor = async () => {
            try {
                await this.recordAndRecognize('fingerprinting', 10);
            } catch (error) {
                console.error('Error in continuous monitoring:', error);
            }
            
            // Schedule next monitoring
            setTimeout(monitor, interval * 1000);
        };
        
        // Start monitoring
        monitor();
    }

    /**
     * Check system dependencies
     */
    checkDependencies() {
        const commands = ['arecord', 'ffmpeg'];
        
        commands.forEach(cmd => {
            exec(`which ${cmd}`, (error) => {
                if (error) {
                    console.warn(`Warning: ${cmd} not found. Please install it.`);
                } else {
                    console.log(`✓ ${cmd} is available`);
                }
            });
        });
    }
}

// CLI Interface
function main() {
    // Configuration
    const API_BASE_URL = process.env.API_BASE_URL || "https://your-render-app.onrender.com";
    const API_KEY = process.env.API_KEY || "your-api-key-here";
    const DEVICE_ID = process.env.DEVICE_ID || "pi-001";
    
    // Create recognition instance
    const pi = new MusicRecognitionPi(API_BASE_URL, API_KEY, DEVICE_ID);
    
    // Check dependencies
    pi.checkDependencies();
    
    console.log("PlayFair Music Recognition Pi (Node.js)");
    console.log("=======================================");
    console.log("1. Manual Recognition");
    console.log("2. Start Command Server (for web app control)");
    console.log("3. Continuous Monitoring");
    console.log("");
    
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    rl.question('Select mode (1-3): ', (choice) => {
        if (choice === '1') {
            // Manual recognition
            rl.question('Method (fingerprinting/humming): ', (method) => {
                if (!['fingerprinting', 'humming'].includes(method)) {
                    method = 'fingerprinting';
                }
                
                rl.question('Recording duration (seconds): ', (duration) => {
                    const dur = parseInt(duration) || 30;
                    pi.recordAndRecognize(method, dur).finally(() => {
                        rl.close();
                    });
                });
            });
        }
        else if (choice === '2') {
            // Start command server for web app
            rl.close();
            pi.startListeningServer();
        }
        else if (choice === '3') {
            // Continuous monitoring
            rl.question('Monitoring interval (seconds): ', (interval) => {
                const int = parseInt(interval) || 60;
                rl.close();
                pi.continuousMonitoring(int);
            });
        }
        else {
            console.log('Invalid choice');
            rl.close();
        }
    });
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down gracefully...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\nReceived SIGTERM, shutting down...');
    process.exit(0);
});

if (require.main === module) {
    main();
}

module.exports = MusicRecognitionPi;