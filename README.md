# Speed Tracker App

A mobile-friendly web application that tracks speed and sends data to an ESP32 when speed reaches a threshold (5-10 km/h) to trigger sensors.

## Features

- 📱 **Android Compatible**: Works on mobile browsers and can be installed as a PWA
- 🎯 **Live Speed Display**: Shows real-time speed in km/h
- 🎚️ **Speed Slider**: Simulate speed for testing without GPS
- 📡 **GPS Integration**: Uses device GPS to track actual speed
- 🔔 **Threshold Detection**: Automatically detects when speed enters 5-10 km/h range
- 📤 **ESP32 Communication**: Sends JSON data to ESP32 when threshold is reached
- 📊 **Activity Logging**: Tracks all speed data and communication events

## Files

- `index.html` - Main application interface
- `styles.css` - Modern, mobile-optimized styling
- `app.js` - Core application logic
- `mock-esp32-server.js` - Mock ESP32 server for testing
- `package.json` - Node.js dependencies (for mock server)

## Setup

### 1. Run the Mock ESP32 Server (for testing)

```bash
# Install Node.js if you haven't already
# Then run:
node mock-esp32-server.js
```

The server will start on `http://0.0.0.0:80` (or configure a different port).

### 2. Open the App

Simply open `index.html` in a web browser. For Android:

1. Transfer files to your Android device
2. Open `index.html` in Chrome or any modern browser
3. Or use a local web server for better functionality

### 3. Configure ESP32 URL

In the app, set the ESP32 server URL:
- Default: `http://192.168.1.100:80/speed`
- For local testing: `http://localhost:80/speed` or `http://YOUR_IP:80/speed`

## Usage

1. **Choose Speed Source**:
   - Toggle "Use GPS Speed" to track real GPS speed
   - Or use the slider to simulate speed

2. **Set Threshold**:
   - Default: 5-10 km/h
   - Adjust min/max values as needed

3. **Monitor**:
   - Speed display updates in real-time
   - Status indicator shows when threshold is active
   - Activity log shows all events

4. **ESP32 Communication**:
   - When speed enters threshold range, JSON is automatically sent
   - JSON format:
     ```json
     {
       "speed": 7.5,
       "timestamp": "2024-01-01T12:00:00.000Z",
       "threshold": {
         "min": 5,
         "max": 10
       },
       "inThreshold": true
     }
     ```

## ESP32 Integration

For your actual ESP32, create an endpoint that:
1. Receives POST requests at `/speed`
2. Parses the JSON data
3. Triggers sensors when `inThreshold` is `true` and speed is in range

Example ESP32 code structure:
```cpp
// Handle POST /speed
if (request->url() == "/speed") {
    // Parse JSON
    // Check if speed is in threshold
    // Trigger sensors
}
```

## Mobile Installation (PWA)

To install as a Progressive Web App on Android:

1. Open the app in Chrome
2. Tap the menu (three dots)
3. Select "Add to Home Screen"
4. The app will work like a native app

## Notes

- GPS speed requires location permissions
- Some browsers may not provide direct speed values and will calculate from position changes
- For production, use HTTPS for secure communication
- Adjust the ESP32 URL to match your network configuration

## Troubleshooting

- **GPS not working**: Check location permissions in browser settings
- **Can't connect to ESP32**: Verify IP address and port, check firewall settings
- **Speed always 0**: Ensure GPS permissions are granted and location services are enabled

