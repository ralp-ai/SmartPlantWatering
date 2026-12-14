
require("dotenv").config();

const http = require("http");
const { createClient } = require("@supabase/supabase-js");

const HOST = "0.0.0.0";
const PORT = process.env.PORT || 3000;

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase environment variables!");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
console.log("Supabase URL:", supabaseUrl);
console.log("Supabase Key Loaded:", !!supabaseKey);

function formatSensorData(row) {
    return {
        moisturePercent: row.moisture_percent,
        rawValue: row.raw_value,
        pumpOn: row.pump_on,
        safetyLockout: row.safety_lockout,
        receivedAt: row.created_at
    };
}

const server = http.createServer(async (req, res) => {
    console.log("Incoming request:", req.method, req.url);

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    const path = req.url.split("?")[0];

    // GET latest sensor reading
    if (req.method === "GET" && path === "/sensor") {
        try {
            const { data, error } = await supabase
                .from("sensor_readings")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) throw error;

            const latestSensorData = data
                ? formatSensorData(data)
                : null;

            res.writeHead(200);
            res.end(JSON.stringify({
                status: "success",
                data: latestSensorData
            }));
        } catch (error) {
            console.error("Database error:", error.message);
            res.writeHead(500);
            res.end(JSON.stringify({
                status: "error",
                message: "Could not retrieve sensor data"
            }));
        }

        return;
    }

    // POST sensor reading from ESP32
    if (req.method === "POST" && path === "/sensor") {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", async () => {
            try {
                const sensorData = JSON.parse(body);

                const { data, error } = await supabase
                    .from("sensor_readings")
                    .insert([{
                        moisture_percent: sensorData.moisturePercent,
                        raw_value: sensorData.rawValue,
                        pump_on: sensorData.pumpOn,
                        safety_lockout: sensorData.safetyLockout
                    }])
                    .select()
                    .single();

                if (error) throw error;

                console.log("New Sensor Reading Saved!");
                console.log("Moisture:", sensorData.moisturePercent + "%");
                console.log("Raw Value:", sensorData.rawValue);

                res.writeHead(200);
                res.end(JSON.stringify({
                    status: "success",
                    message: "Sensor data saved to Supabase!",
                    data: formatSensorData(data)
                }));

            } catch (error) {
                console.error("Error saving sensor data:", error.message);

                res.writeHead(500);
                res.end(JSON.stringify({
                    status: "error",
                    message: "Could not save sensor data"
                }));
            }
        });

        return;
    }

    // GET historical sensor readings
    if (req.method === "GET" && path === "/history") {
        try {
            const { data, error } = await supabase
                .from("sensor_readings")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(100);

            if (error) throw error;

            res.writeHead(200);
            res.end(JSON.stringify({
                status: "success",
                data: data.map(formatSensorData)
            }));
        } catch (error) {
            console.error("History error:", error.message);

            res.writeHead(500);
            res.end(JSON.stringify({
                status: "error",
                message: "Could not retrieve sensor history"
            }));
        }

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
});
