const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const createToken = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1d" });

const requireRole = (role) => (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: "Please login" });
    }

    if (req.user.role !== role) {
        return res.status(403).json({ message: "Access denied" });
    }
    next();
};

// the id in the URL must be the logged in user's id
const ownId = (param) => (req, res, next) => {
    if (Number(req.params[param]) !== req.user.id) {
        return res.status(403).json({ message: "Access denied" });
    }
    next();
};

// the database record must belong to the logged in user
const ownRecord = (sql, param) => async (req, res, next) => {
    const id = Number(req.params[param]);

    if (!Number.isInteger(id)) {
        return res.status(400).json({ message: "Invalid id" });
    }

    const result = await pool.query(sql, [id, req.user.id]);

    if (result.rows.length === 0) {
        return res.status(403).json({ message: "Access denied" });
    }
    next();
};

const ownOffer = ownRecord(
    "SELECT 1 FROM offers WHERE id = $1 AND driver_id = $2", "offerId");
const ownAcceptedTrip = ownRecord(
    "SELECT 1 FROM offers WHERE trip_id = $1 AND driver_id = $2 AND status = 'ACCEPTED'", "tripId");
const ownTrip = ownRecord(
    "SELECT 1 FROM trips WHERE id = $1 AND passenger_id = $2", "tripId");

module.exports = { createToken, requireRole, ownId, ownOffer, ownAcceptedTrip, ownTrip };