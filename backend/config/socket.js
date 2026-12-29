const WebSocket = require("ws");

const drivers = new Map();
const passengers = new Map();

const send = (ws, data) => {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
};

const registerDriver = (id, ws) => drivers.set(Number(id), ws);
const registerPassenger = (id, ws) => passengers.set(ws, Number(id));
const unregisterPassenger = (ws) => passengers.delete(ws);
const getConnectedDriverIds = () => [...drivers.keys()];

const unregisterDriver = (ws) => {
    for (const [id, socket] of drivers) {
        if (socket === ws) drivers.delete(id);
    }
};

const sendTripNotification = (driverId, trip) => {
    send(drivers.get(Number(driverId)), { type: "newTrip", trip });
};

const notifyTripTaken = (tripId, acceptedDriverId) => {
    for (const [id, ws] of drivers) {
        if (id !== Number(acceptedDriverId)) {
            send(ws, { type: "tripTaken", tripId: Number(tripId) });
        }
    }
};

const notifyPassenger = (passengerId, tripId, status) => {
    for (const [ws, id] of passengers) {
        if (id === Number(passengerId)) {
            send(ws, { type: "tripStatus", tripId: Number(tripId), status });
        }
    }
};

module.exports = {
    registerDriver,
    unregisterDriver,
    registerPassenger,
    unregisterPassenger,
    getConnectedDriverIds,
    sendTripNotification,
    notifyTripTaken,
    notifyPassenger
};