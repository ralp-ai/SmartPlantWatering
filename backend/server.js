
const http = require("http");

const HOST = "0.0.0.0";
const PORT = process.env.PORT || 3000;
let latestSensorData = null;

const server = http.createServer((req, res) => {
    console.log("Incoming request:", req.method, req.url);
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");

    if (req.method === "GET" && req.url.split("?")[0] === "/sensor") {
        res.writeHead(200);
        res.end(JSON.stringify({
            status: "success",
            message: "Smart Plant Watering Backend is running!"
        }));
        return;
    }

    if (req.method === "POST" && req.url === "/sensor") {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", () => {
            try {
                const sensorData = JSON.parse(body);
                latestSensorData = {
                    moisturePercent: sensorData.moisturePercent,
                    rawValue: sensorData.rawValue,
                    pumpOn: sensorData.pumpOn,
                    safetyLockout: sensorData.safetyLockout,
                    receivedAt: new Date().toISOString()
                };

                console.log("New Sensor Reading:");
                console.log("Moisture:", sensorData.moisturePercent + "%");
                console.log("Raw Value:", sensorData.rawValue);

                res.writeHead(200);
                res.end(JSON.stringify({
                    status: "success",
                    message: "Sensor data received!"
                }));
            } catch (error) {
                res.writeHead(400);
                res.end(JSON.stringify({
                    status: "error",
                    message: "Invalid sensor data"
                }));
            }
        });

        return;
    }
    if (req.method === "GET" && req.url === "/sensor") {
        res.writeHead(200);
        res.end(JSON.stringify({
            status: "success",
            data: latestSensorData
        }));
        return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({
        status: "error",
        message: "Endpoint not found"
    }));
});

server.listen(PORT, HOST, () => {
    console.log("Smart Plant Watering Backend Started!");
    console.log(`Server running on port ${PORT}`);
    console.log(`Network URL: http://192.168.1.8:${PORT}`);
});
