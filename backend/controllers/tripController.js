const pool = require("../config/db");
const { notifyPassenger } = require("../config/socket");
const { dispatchTrip } = require("../services/dispatch");

const addTrip = async (req, res) => {
    try {
        const { trip_code, pickup, destination, passenger_id } = req.body;

        if (!trip_code || !pickup || !destination || !passenger_id) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const passenger = await pool.query(
            "SELECT id FROM passengers WHERE id = $1",
            [passenger_id]
        );

        if (passenger.rows.length === 0) {
            return res.status(404).json({ message: "Passenger not found" });
        }

        const route = await pool.query(
            `SELECT distance_km FROM route_distances
             WHERE (pickup = $1 AND destination = $2)
                OR (pickup = $2 AND destination = $1)`,
            [pickup.trim().toLowerCase(), destination.trim().toLowerCase()]
        );

        if (route.rows.length === 0) {
            return res.status(400).json({ message: "Distance not available for this route" });
        }

        const distance = route.rows[0].distance_km;
        const baseFare = 50;
        const perKmRate = 12;
        const totalFare = baseFare + (distance * perKmRate);
        const gstAmount = totalFare * (5 / 100);
        const finalFare = totalFare + gstAmount;

        const result = await pool.query(
            `INSERT INTO trips
             (trip_code, pickup_location, destination, passenger_id,
              distance_km, base_fare, per_km_rate, total_fare,
              gst_amount, final_fare)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING *`,
            [trip_code, pickup, destination, passenger_id, distance,
             baseFare, perKmRate, totalFare, gstAmount, finalFare]
        );

        const trip = result.rows[0];

     
        await dispatchTrip(trip.id);

        return res.status(201).json({ message: "Trip created successfully", trip });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

const completeTrip = async (req, res) => {
    let client;

    try {
        const { tripId } = req.params;

        client = await pool.connect();
        await client.query("BEGIN");

        const tripResult = await client.query(
            "SELECT * FROM trips WHERE id = $1 FOR UPDATE",
            [tripId]
        );

        if (tripResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Trip not found" });
        }

        const trip = tripResult.rows[0];

        if (trip.status !== "ONGOING") {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: "Only ongoing trips can be completed" });
        }

        const offerResult = await client.query(
            "SELECT * FROM offers WHERE trip_id = $1 AND status = 'ACCEPTED' FOR UPDATE",
            [tripId]
        );

        if (offerResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Accepted offer not found" });
        }

        const driverId = offerResult.rows[0].driver_id;

        await client.query("UPDATE trips SET status = 'COMPLETED' WHERE id = $1", [tripId]);
        await client.query("UPDATE drivers SET status = 'AVAILABLE' WHERE id = $1", [driverId]);
        await client.query("COMMIT");

        notifyPassenger(trip.passenger_id, tripId, "COMPLETED");

        return res.status(200).json({
            message: "Trip completed successfully",
            tripId: Number(tripId),
            driverId,
            tripStatus: "COMPLETED",
            driverStatus: "AVAILABLE"
        });

    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("Complete trip error:", error);
        return res.status(500).json({ message: "Internal server error" });

    } finally {
        if (client) client.release();
    }
};

const getTrip = async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM trips WHERE id = $1", [req.params.tripId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Trip not found" });
        }

        return res.status(200).json({ trip: result.rows[0] });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = { addTrip, completeTrip, getTrip };