const pool = require("../config/db");

const addPassenger = async (req, res) => {
    try {
        const { name, email, phone } = req.body;

        if (!name || !email || !phone) {
            return res.status(400).json({
                message: "Name, email and phone are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO passengers (name, email, phone)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [name, email, phone]
        );

        res.status(201).json({
            message: "Passenger created successfully",
            passenger: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email or phone already exists"
            });
        }

        res.status(500).json({
            message: "Internal server error"
        });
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

module.exports = { addPassenger, getCompletedTrips };