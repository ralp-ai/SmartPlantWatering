const API_URL = "https://smart-plant-watering-backend-rvns.onrender.com/sensor";

async function updateDashboard() {
    try {
        const response = await fetch(API_URL);
        const result = await response.json();

        if (result.status === "success" && result.data) {
            const data = result.data;

            document.getElementById("connectionStatus").textContent = "Connected";
            document.getElementById("backendStatus").textContent = "Online";

            document.getElementById("moistureValue").textContent =
                data.moisturePercent;

            document.getElementById("rawValue").textContent =
                data.rawValue;  

            // Water Pump Status
            const pumpStatus = document.getElementById("pumpStatus");

            pumpStatus.textContent = data.pumpOn ? "ON" : "OFF";

            pumpStatus.className = data.pumpOn
                ? "card-value status-good"
                : "card-value status-neutral";

            // Safety Lockout Status
            const lockoutStatus = document.getElementById("lockoutStatus");

            lockoutStatus.textContent = data.safetyLockout
                ? "ACTIVE"
                : "INACTIVE";

            lockoutStatus.className = data.safetyLockout
                ? "card-value status-warning"
                : "card-value status-good";

            document.getElementById("moistureBar").style.width =
                data.moisturePercent + "%";

            const moistureStatus = document.getElementById("moistureStatus");

            if (data.moisturePercent < 30) {
                moistureStatus.textContent = "Soil is dry";
                moistureStatus.style.color = "#ff4757";
                document.getElementById("moistureBar").style.background =
                    "#ff4757";

            } else if (data.moisturePercent < 40) {
                moistureStatus.textContent = "Soil moisture is moderate";
                moistureStatus.style.color = "#ffa502";
                document.getElementById("moistureBar").style.background =
                    "#ffa502";
            } else {
                moistureStatus.textContent = "Soil is moist";
                moistureStatus.style.color = "#2ed573";
                document.getElementById("moistureBar").style.background =
                    "#2ed573";
            }

            document.getElementById("lastUpdate").textContent =
                new Date(data.receivedAt).toLocaleTimeString();
        }
    } catch (error) {
        document.getElementById("connectionStatus").textContent =
            "Disconnected";

        document.getElementById("backendStatus").textContent =
            "Offline";
    }
}

updateDashboard();
setInterval(updateDashboard, 2000);