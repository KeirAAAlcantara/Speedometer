// Mock ESP32 Server for Testing
// Run with: node mock-esp32-server.js

const http = require('http');
const url = require('url');

const PORT = 80;
const HOST = '0.0.0.0'; // Listen on all interfaces

const server = http.createServer((req, res) => {
    // Enable CORS for mobile browsers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    
    // Handle speed endpoint
    if (parsedUrl.pathname === '/speed' && req.method === 'POST') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                
                console.log('\n=== Speed Data Received ===');
                console.log(`Speed: ${data.speed} km/h`);
                console.log(`Timestamp: ${data.timestamp}`);
                console.log(`In Threshold: ${data.inThreshold}`);
                console.log(`Threshold Range: ${data.threshold.min} - ${data.threshold.max} km/h`);
                console.log('==========================\n');
                
                // Simulate sensor trigger logic
                if (data.inThreshold && data.speed >= data.threshold.min && data.speed <= data.threshold.max) {
                    console.log('🔔 SENSOR TRIGGERED! Speed is in threshold range.');
                    // Here you would trigger your actual sensors
                }
                
                // Send success response
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    success: true,
                    message: 'Speed data received',
                    triggered: data.inThreshold
                }));
            } catch (error) {
                console.error('Error parsing JSON:', error);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    success: false,
                    error: 'Invalid JSON'
                }));
            }
        });
    } else if (parsedUrl.pathname === '/status' && req.method === 'GET') {
        // Health check endpoint
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'online',
            server: 'Mock ESP32',
            timestamp: new Date().toISOString()
        }));
    } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            error: 'Not found'
        }));
    }
});

server.listen(PORT, HOST, () => {
    console.log(`\n🚀 Mock ESP32 Server running`);
    console.log(`📍 Listening on http://${HOST}:${PORT}`);
    console.log(`📡 Speed endpoint: http://${HOST}:${PORT}/speed`);
    console.log(`💚 Status endpoint: http://${HOST}:${PORT}/status`);
    console.log(`\nWaiting for speed data...\n`);
});

// Handle errors
server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use.`);
        console.error('Try using a different port or stop the other server.');
    } else {
        console.error('Server error:', error);
    }
    process.exit(1);
});

