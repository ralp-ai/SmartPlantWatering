
// ==========================================
// SMART PLANT WATERING DASHBOARD
// ==========================================

// Render backend API
const API_URL = "https://smart-plant-watering-backend-rvns.onrender.com";

// Chart variable
let moistureChart = null;

// Refresh interval: 10 seconds
const REFRESH_INTERVAL = 10000;


// ==========================================
// INITIALIZE MOISTURE HISTORY CHART
// ==========================================

function initializeChart() {
    const canvas = document.getElementById("moistureChart");

    if (!canvas || typeof Chart === "undefined") {
        console.error("Chart.js or chart canvas not found.");
        return;
    }

    moistureChart = new Chart(canvas, {
        type: "line",

        data: {
            labels: [],

            datasets: [{
                label: "Soil Moisture (%)",
                data: [],
                borderColor: "#00d9ff",
                backgroundColor: "rgba(0, 217, 255, 0.15)",
                borderWidth: 3,
                fill: true,
                tension: 0.35,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: "#00d9ff"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    labels: {
                        color: "#ffffff"
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#b8c7d9",
                        maxTicksLimit: 8
                    },
                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                },

                y: {
                    min: 0,
                    max: 100,
                    title: {
                        display: true,
                        text: "Moisture (%)",
                        color: "#b8c7d9"
                    },
                    ticks: {
                        color: "#b8c7d9",
                        callback: value => value + "%"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                }
            }
        }
    });
}


// ==========================================
// UPDATE CONNECTION STATUS
// ==========================================

function updateConnectionStatus(connected) {
    const connectionStatus =
        document.getElementById("connectionStatus");

    const backendStatus =
        document.getElementById("backendStatus");

    const statusDot =
        document.querySelector(".status-dot");

    if (connectionStatus) {
        connectionStatus.textContent =
            connected ? "Connected" : "Disconnected";
    }

    if (backendStatus) {
        backendStatus.textContent =
            connected ? "Online" : "Offline";
    }

    if (statusDot) {
        statusDot.style.backgroundColor =
            connected ? "#2ed573" : "#ff4757";
    }
}


// ==========================================
// UPDATE LATEST SENSOR INFORMATION
// ==========================================

async function fetchLatestReading() {
    try {
        const response = await fetch(`${API_URL}/sensor`);

        if (!response.ok) {
            throw new Error("Could not retrieve latest reading.");
        }

        const result = await response.json();

        if (result.status !== "success") {
            throw new Error("Backend returned an error.");
        }

        updateConnectionStatus(true);

        const data = result.data;

        if (!data) {
            return;
        }

        // Soil moisture
        const moisture = Number(data.moisturePercent);

        document.getElementById("moistureValue").textContent =
            moisture;

        document.getElementById("moistureBar").style.width =
            `${Math.max(0, Math.min(100, moisture))}%`;

        const moistureStatus =
            document.getElementById("moistureStatus");

        if (moisture < 30) {
            moistureStatus.textContent = "Soil is dry";
        } else if (moisture < 40) {
            moistureStatus.textContent = "Moisture recovering";
        } else {
            moistureStatus.textContent = "Soil moisture is sufficient";
        }

        // Pump status
        document.getElementById("pumpStatus").textContent =
            data.pumpOn ? "ON" : "OFF";

        document.getElementById("pumpDescription").textContent =
            data.pumpOn
                ? "Water pump is running"
                : "Water pump is inactive";

        // Raw sensor value
        document.getElementById("rawValue").textContent =
            data.rawValue;

        // Safety lockout
        document.getElementById("lockoutStatus").textContent =
            data.safetyLockout ? "ACTIVE" : "INACTIVE";

        document.getElementById("lockoutDescription").textContent =
            data.safetyLockout
                ? "Pump safety lockout is active"
                : "System safety is normal";

        // Last update
        if (data.receivedAt) {
            document.getElementById("lastUpdate").textContent =
                new Date(data.receivedAt).toLocaleString();
        }

    } catch (error) {
        console.error("Latest reading error:", error);
        updateConnectionStatus(false);
    }
}


// ==========================================
// FETCH AND DISPLAY SENSOR HISTORY
// ==========================================

async function fetchSensorHistory() {
    const historyStatus =
        document.getElementById("historyStatus");

    try {
        const response = await fetch(`${API_URL}/history`);

        if (!response.ok) {
            throw new Error("Could not retrieve sensor history.");
        }

        const result = await response.json();

        if (result.status !== "success") {
            throw new Error("History request failed.");
        }

        const readings = result.data || [];

        if (!moistureChart) {
            throw new Error("Moisture chart is not initialized.");
        }

        // Sort readings from oldest to newest
        readings.sort((a, b) =>
            new Date(a.receivedAt) - new Date(b.receivedAt)
        );

        // Prepare chart labels and values
        const labels = readings.map(reading =>
            new Date(reading.receivedAt).toLocaleString()
        );

        const moistureValues = readings.map(reading =>
            Number(reading.moisturePercent)
        );

        // Update chart
        moistureChart.data.labels = labels;

        moistureChart.data.datasets[0].data =
            moistureValues;

        moistureChart.update();

        if (historyStatus) {
            historyStatus.textContent =
                readings.length > 0
                    ? `Showing ${readings.length} historical sensor readings.`
                    : "No sensor history available yet.";
        }

    } catch (error) {
        console.error("History error:", error);

        if (historyStatus) {
            historyStatus.textContent =
                "Unable to load sensor history. Please try again.";
        }
    }
}


// ==========================================
// REFRESH DASHBOARD
// ==========================================

async function refreshDashboard() {
    await Promise.all([
        fetchLatestReading(),
        fetchSensorHistory()
    ]);
}


// ==========================================
// START DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    initializeChart();

    // Load dashboard immediately
    refreshDashboard();

    // Automatically refresh every 10 seconds
    setInterval(refreshDashboard, REFRESH_INTERVAL);

});
