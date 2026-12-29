const pool = require("../config/db");


const addDriver = async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                message: "Name and email are required"
            });
        }

        const result = await pool.query(
            "INSERT INTO drivers (name, email) VALUES ($1, $2) RETURNING *",
            [name, email]
        );

        res.status(201).json({
            message: "Driver created successfully",
            driver: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Internal server error"
        });
    }
};


const getDrivers = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM drivers"
        )
        res.status(200).json({
            drivers: result.rows
        })
    } catch (err) {
        console.log(err)
        res.status(500).json({
            message: "Internal sever error"
        });
    }
}


const updateDriverStatus = async (req, res) => {
    try {
        const { driverId } = req.params;
        const { status } = req.body;

     
        if (!["AVAILABLE", "OFFLINE"].includes(status)) {
            return res.status(400).json({
                message: "Invalid driver status"
            });
        }

      //only update for not busy driverss
        const result = await pool.query(
            `UPDATE drivers
             SET status = $1
             WHERE id = $2
             AND status IN ('AVAILABLE', 'OFFLINE')
             RETURNING *`,
            [status, driverId]
        );

        if (result.rows.length === 0) {

            
            const driverResult = await pool.query(
                "SELECT * FROM drivers WHERE id = $1",
                [driverId]
            );

            if (driverResult.rows.length === 0) {
                return res.status(404).json({
                    message: "Driver not found"
                });
            }

            return res.status(409).json({
                message: "Driver cannot change status while on an ongoing trip"
            });
        }

        return res.status(200).json({
            message: "Driver status updated successfully",
            driver: result.rows[0]
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error"
        });
    }
};

const getActiveTrip = async (req, res) => {
    try {
        const { driverId } = req.params;

        const result = await pool.query(
            `SELECT 
                t.*,
                o.id AS offer_id,
                p.name AS passenger_name,
                p.phone AS passenger_phone

             FROM trips t

             JOIN offers o ON t.id = o.trip_id

             LEFT JOIN passengers p
             ON t.passenger_id = p.id

             WHERE o.driver_id = $1
             AND o.status = 'ACCEPTED'
             AND t.status = 'ONGOING'

             ORDER BY t.created_at DESC, t.id DESC
             LIMIT 1`,
            [driverId]
        );

        return res.status(200).json({
            trip: result.rows[0] || null
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


module.exports = {
    addDriver,
    getDrivers,
    updateDriverStatus,
    getActiveTrip
};