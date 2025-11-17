// Global state
let currentSpeed = 0;
let watchId = null;
let lastSentSpeed = null;
let isInThreshold = false;
let thresholdCheckInterval = null;

// DOM elements
const speedValue = document.getElementById('speedValue');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const speedSlider = document.getElementById('speedSlider');
const useGPS = document.getElementById('useGPS');
const thresholdMin = document.getElementById('thresholdMin');
const thresholdMax = document.getElementById('thresholdMax');
const esp32Url = document.getElementById('esp32Url');
const lastSent = document.getElementById('lastSent');
const connectionStatus = document.getElementById('connectionStatus');
const log = document.getElementById('log');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    startSpeedMonitoring();
    addLog('System initialized', 'info');
});

// Event listeners
function setupEventListeners() {
    speedSlider.addEventListener('input', (e) => {
        if (!useGPS.checked) {
            currentSpeed = parseFloat(e.target.value);
            updateSpeedDisplay();
            checkThreshold();
        }
    });

    useGPS.addEventListener('change', (e) => {
        if (e.target.checked) {
            startGPS();
            speedSlider.disabled = true;
        } else {
            stopGPS();
            speedSlider.disabled = false;
            currentSpeed = parseFloat(speedSlider.value);
            updateSpeedDisplay();
        }
    });

    thresholdMin.addEventListener('change', () => {
        checkThreshold();
    });

    thresholdMax.addEventListener('change', () => {
        checkThreshold();
    });
}

// GPS Speed Tracking
function startGPS() {
    if (!navigator.geolocation) {
        addLog('GPS not supported by this browser', 'error');
        useGPS.checked = false;
        return;
    }

    const options = {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
    };

    watchId = navigator.geolocation.watchPosition(
        (position) => {
            // Calculate speed from GPS coordinates
            // Note: Most browsers don't provide speed directly
            // We'll use a mock calculation or request high accuracy
            if (position.coords.speed !== null && position.coords.speed !== undefined) {
                // Convert m/s to km/h
                currentSpeed = position.coords.speed * 3.6;
            } else {
                // Fallback: simulate speed based on position changes
                currentSpeed = simulateSpeedFromPosition(position);
            }
            updateSpeedDisplay();
            checkThreshold();
        },
        (error) => {
            addLog(`GPS Error: ${error.message}`, 'error');
            useGPS.checked = false;
            stopGPS();
        },
        options
    );

    addLog('GPS tracking started', 'info');
}

function stopGPS() {
    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
        addLog('GPS tracking stopped', 'info');
    }
}

// Simulate speed from position (fallback when speed is not available)
let lastPosition = null;
let lastTime = null;

function simulateSpeedFromPosition(position) {
    const now = Date.now();
    
    if (lastPosition && lastTime) {
        const distance = calculateDistance(
            lastPosition.coords.latitude,
            lastPosition.coords.longitude,
            position.coords.latitude,
            position.coords.longitude
        );
        const timeDiff = (now - lastTime) / 1000; // seconds
        const speed = timeDiff > 0 ? (distance / timeDiff) * 3.6 : 0; // km/h
        
        lastPosition = position;
        lastTime = now;
        return speed;
    }
    
    lastPosition = position;
    lastTime = now;
    return 0;
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
}

// Speed Display
function updateSpeedDisplay() {
    speedValue.textContent = currentSpeed.toFixed(1);
    speedSlider.value = currentSpeed;
}

// Threshold Detection
function checkThreshold() {
    const min = parseFloat(thresholdMin.value);
    const max = parseFloat(thresholdMax.value);
    
    const wasInThreshold = isInThreshold;
    isInThreshold = currentSpeed >= min && currentSpeed <= max;
    
    if (isInThreshold && !wasInThreshold) {
        // Entered threshold zone
        statusIndicator.classList.add('triggered');
        statusText.textContent = 'Threshold Active';
        addLog(`Speed entered threshold: ${currentSpeed.toFixed(1)} km/h`, 'info');
        sendSpeedToESP32();
    } else if (!isInThreshold && wasInThreshold) {
        // Exited threshold zone
        statusIndicator.classList.remove('triggered');
        updateStatusText();
        addLog(`Speed exited threshold: ${currentSpeed.toFixed(1)} km/h`, 'info');
    } else if (isInThreshold) {
        // Still in threshold - send periodic updates
        sendSpeedToESP32();
    } else {
        updateStatusText();
    }
}

function updateStatusText() {
    if (currentSpeed === 0) {
        statusIndicator.classList.remove('active', 'triggered');
        statusText.textContent = 'Stopped';
    } else {
        statusIndicator.classList.add('active');
        statusIndicator.classList.remove('triggered');
        statusText.textContent = 'Moving';
    }
}

// ESP32 Communication
async function sendSpeedToESP32() {
    const url = esp32Url.value.trim();
    
    if (!url) {
        addLog('ESP32 URL not configured', 'error');
        return;
    }

    // Don't send duplicate values too frequently
    if (lastSentSpeed === currentSpeed) {
        return;
    }

    const data = {
        speed: parseFloat(currentSpeed.toFixed(2)),
        timestamp: new Date().toISOString(),
        threshold: {
            min: parseFloat(thresholdMin.value),
            max: parseFloat(thresholdMax.value)
        },
        inThreshold: isInThreshold
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
            // Add timeout for mobile networks
            signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
            lastSentSpeed = currentSpeed;
            lastSent.textContent = new Date().toLocaleTimeString();
            connectionStatus.textContent = 'Connected';
            connectionStatus.style.color = '#4caf50';
            addLog(`Sent: ${currentSpeed.toFixed(1)} km/h to ESP32`, 'success');
        } else {
            throw new Error(`HTTP ${response.status}`);
        }
    } catch (error) {
        connectionStatus.textContent = 'Connection Failed';
        connectionStatus.style.color = '#f44336';
        addLog(`Failed to send: ${error.message}`, 'error');
    }
}

// Logging
function addLog(message, type = 'info') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    const timestamp = new Date().toLocaleTimeString();
    entry.textContent = `[${timestamp}] ${message}`;
    log.insertBefore(entry, log.firstChild);
    
    // Keep only last 50 entries
    while (log.children.length > 50) {
        log.removeChild(log.lastChild);
    }
}

// Start monitoring
function startSpeedMonitoring() {
    if (useGPS.checked) {
        startGPS();
    } else {
        currentSpeed = parseFloat(speedSlider.value);
        updateSpeedDisplay();
    }
    
    // Periodic threshold check
    thresholdCheckInterval = setInterval(() => {
        checkThreshold();
    }, 500); // Check every 500ms
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    stopGPS();
    if (thresholdCheckInterval) {
        clearInterval(thresholdCheckInterval);
    }
});

