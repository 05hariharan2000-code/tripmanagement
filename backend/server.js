require("dotenv").config();

const http = require("http");
const WebSocket = require("ws");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const pool = require("./config/db");
const {
    registerDriver,
    unregisterDriver,
    registerPassenger,
    unregisterPassenger
} = require("./config/socket");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

wss.on("connection", (ws) => {
    ws.on("message", (message) => {
        try {
            const data = JSON.parse(message.toString());
            // throws if the token is missing, fake or expired
            const user = jwt.verify(data.token, process.env.JWT_SECRET);

            if (data.type === "driverLogin" && user.role === "driver") {
                registerDriver(user.id, ws);
                console.log("Connected Driver ID:", user.id);
            }

            if (data.type === "passengerLogin" && user.role === "passenger") {
                registerPassenger(user.id, ws);
                console.log("Connected Passenger ID:", user.id);
            }
        } catch (error) {
            console.log("WebSocket login rejected:", error.message);
            ws.close();
        }
    });

    ws.on("close", () => {
        unregisterDriver(ws);
        unregisterPassenger(ws);
    });
});

app.use("/", require("./routes/driverRoutes"));
app.use("/", require("./routes/tripRoutes"));
app.use("/", require("./routes/offerRoutes"));
app.use("/", require("./routes/passengerRoutes"));
app.use("/", require("./routes/driverAuthRoutes"));

app.get("/", (req, res) => {
    res.send("Trip Offer Management API is running");
});

const PORT = process.env.PORT || 5000;

pool.query("SELECT current_database()")
    .then((result) => console.log("Connected database:", result.rows[0].current_database))
    .catch((error) => console.log("Database check failed:", error.message));

require("./services/dispatch").startDispatcher();

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));