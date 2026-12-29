const pool = require("../config/db");
const bcrypt = require("bcrypt");
const { createToken } = require("../middleware/auth");

const addPassenger = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password || password.length < 8) {
            return res.status(400).json({ message: "Fill all fields. Password needs 8 characters" });
        }

        const hashed = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO passengers (name, email, phone, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, phone`,
            [name, email.toLowerCase(), phone, hashed]
        );
        const passenger = result.rows[0];

        res.status(201).json({ passenger, token: createToken(passenger.id, "passenger") });
    } catch (error) {
        console.error(error);
        if (error.code === "23505") {
            return res.status(409).json({ message: "Email or phone already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};

const loginPassenger = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const result = await pool.query(
            "SELECT * FROM passengers WHERE LOWER(email) = LOWER($1)",
            [email]
        );
        const found = result.rows[0];

        if (!found || !(await bcrypt.compare(password, found.password_hash || ""))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const { password_hash, ...passenger } = found;
        res.json({ passenger, token: createToken(passenger.id, "passenger") });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const getCompletedTrips = async (req, res) => {
    try {
        const passengerId = Number(req.params.passengerId);

        if (!Number.isInteger(passengerId) || passengerId <= 0) {
            return res.status(400).json({
                message: "Invalid passenger id"
            });
        }

        const result = await pool.query(
            `SELECT t.*, d.name AS driver_name
             FROM trips t
            LEFT JOIN offers o
ON o.trip_id = t.id
AND o.status IN ('ACCEPTED', 'COMPLETED')
             LEFT JOIN drivers d ON d.id = o.driver_id
             WHERE t.passenger_id = $1
             AND t.status = 'COMPLETED'
             ORDER BY t.created_at DESC`,
            [passengerId]
        );

        res.status(200).json({
            trips: result.rows
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = { addPassenger, getCompletedTrips,loginPassenger };