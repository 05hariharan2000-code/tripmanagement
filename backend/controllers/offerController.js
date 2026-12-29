const pool = require("../config/db");
const { notifyTripTaken, sendTripNotification, notifyPassenger } = require("../config/socket");
const { dispatchTrip } = require("../services/dispatch");

const createOffer = async (req, res) => {
    let client;

    try {
        const { tripId } = req.params;
        const { driverId } = req.body;

        if (!driverId) {
            return res.status(400).json({ message: "Driver id is required" });
        }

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

        if (trip.status !== "PENDING") {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: "This trip is no longer available" });
        }

        const driverResult = await client.query(
            "SELECT * FROM drivers WHERE id = $1 FOR UPDATE",
            [driverId]
        );

        if (driverResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Driver not found" });
        }

        if (driverResult.rows[0].status !== "AVAILABLE") {
            await client.query("ROLLBACK");
            return res.status(409).json({ message: "Driver is not available" });
        }

        const passengerResult = await client.query(
            "SELECT name FROM passengers WHERE id = $1",
            [trip.passenger_id]
        );

        const result = await client.query(
            "INSERT INTO offers (trip_id, driver_id) VALUES ($1, $2) RETURNING *",
            [tripId, driverId]
        );

        const offer = result.rows[0];
        await client.query("COMMIT");

        sendTripNotification(driverId, {
            ...trip,
            trip_id: trip.id,
            offer_id: offer.id,
            passenger_name: passengerResult.rows[0]?.name
        });

        return res.status(201).json({ message: "Trip offer created successfully", offer });

    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});

        if (error.code === "23505") {
            return res.status(409).json({ message: "This driver has already received this trip offer" });
        }

        console.log(error);
        return res.status(500).json({ message: "Server error" });

    } finally {
        if (client) client.release();
    }
};

const respondToOffer = async (req, res) => {
    let client;

    try {
        const { offerId } = req.params;
        const { status } = req.body;

        if (!["ACCEPTED", "REJECTED"].includes(status)) {
            return res.status(400).json({ message: "Invalid request. Use ACCEPTED or REJECTED" });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        const existingOffer = await client.query(
            "SELECT trip_id FROM offers WHERE id = $1",
            [offerId]
        );

        if (existingOffer.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Offer not found" });
        }

      
        const tripResult = await client.query(
            "SELECT * FROM trips WHERE id = $1 FOR UPDATE",
            [existingOffer.rows[0].trip_id]
        );

        const trip = tripResult.rows[0];

        const result = await client.query(
            "SELECT * FROM offers WHERE id = $1 FOR UPDATE",
            [offerId]
        );

        const offer = result.rows[0];

        if (offer.status === status) {
            await client.query("COMMIT");
            return res.status(200).json({ message: "Response already recorded", offer });
        }

        if (offer.status !== "PENDING") {
            await client.query("ROLLBACK");
            return res.status(409).json({
                message: "This offer has already been responded to",
                currentStatus: offer.status
            });
        }

        if (status === "ACCEPTED") {
            if (["ONGOING", "COMPLETED"].includes(trip.status)) {
                await client.query("ROLLBACK");
                return res.status(409).json({ message: "This trip is no longer available" });
            }

            const driverResult = await client.query(
                "SELECT id FROM drivers WHERE id = $1 AND status = 'AVAILABLE' FOR UPDATE",
                [offer.driver_id]
            );

            if (driverResult.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(409).json({ message: "Driver is not available" });
            }
        }

        const updatedResult = await client.query(
            `UPDATE offers
             SET status = $1, responded_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [status, offerId]
        );

        if (status === "ACCEPTED") {
            await client.query("UPDATE drivers SET status = 'BUSY' WHERE id = $1", [offer.driver_id]);
            await client.query("UPDATE trips SET status = 'ONGOING' WHERE id = $1", [offer.trip_id]);
        }

        await client.query("COMMIT");

        if (status === "REJECTED") {
           
            await dispatchTrip(offer.trip_id);
        } else {
            notifyPassenger(trip.passenger_id, offer.trip_id, "ONGOING");
            notifyTripTaken(offer.trip_id, offer.driver_id);
        }

        return res.status(200).json({
            message: "Offer response submitted successfully",
            offer: updatedResult.rows[0]
        });

    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});

        if (error.code === "23505") {
            return res.status(409).json({ message: "Another driver has already accepted this trip" });
        }

        console.log("Respond to offer error:", error);
        return res.status(500).json({ message: "Server error" });

    } finally {
        if (client) client.release();
    }
};

const getDriverOffers = async (req, res) => {
    try {
        const { driverId } = req.params;
        const { startDate, endDate, page, limit } = req.query;

        const currentPage = Number(page ?? 1);
        const perPage = Number(limit ?? 5);

        if (!Number.isInteger(currentPage) || !Number.isInteger(perPage) ||
            currentPage < 1 || perPage < 1 || perPage > 100) {
            return res.status(400).json({ message: "Invalid pagination parameters" });
        }

        const values = [driverId];
        let where = "WHERE driver_id = $1";

        if (startDate) {
            values.push(startDate);
            where += ` AND created_at >= $${values.length}`;
        }

        if (endDate) {
            values.push(endDate);
            where += ` AND created_at < ($${values.length}::date + INTERVAL '1 day')`;
        }

        const totalsResult = await pool.query(
            `SELECT
                COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
                COUNT(*) FILTER (WHERE status = 'ACCEPTED')::int AS accepted,
                COUNT(*) FILTER (WHERE status = 'REJECTED')::int AS rejected,
                COUNT(*)::int AS total
             FROM offers ${where}`,
            values
        );

        const offers = await pool.query(
            `SELECT * FROM offers ${where}
             ORDER BY created_at DESC, id DESC
             LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
            [...values, perPage, (currentPage - 1) * perPage]
        );

        const totals = totalsResult.rows[0];

        return res.status(200).json({
            message: "Driver offer history fetched successfully",
            offers: offers.rows,
            totals,
            pagination: { currentPage, perPage, totalPages: Math.ceil(totals.total / perPage) }
        });

    } catch (error) {
        console.log(error);

        if (["22007", "22008"].includes(error.code)) {
            return res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD" });
        }

        return res.status(500).json({ message: "Server error" });
    }
};

const getNewTrips = async (req, res) => {
    try {
        const { driverId } = req.params;

        // only shows offers already given to this driver
        const result = await pool.query(
            `SELECT
                o.id AS offer_id, t.id AS trip_id, t.trip_code,
                t.pickup_location, t.destination, t.passenger_id,
                p.name AS passenger_name, p.phone AS passenger_phone,
                t.distance_km, t.base_fare, t.per_km_rate,
                t.total_fare, t.gst_amount, t.final_fare
             FROM offers o
             JOIN trips t ON t.id = o.trip_id
             JOIN passengers p ON p.id = t.passenger_id
             JOIN drivers d ON d.id = o.driver_id
             WHERE o.driver_id = $1
             AND o.status = 'PENDING'
             AND d.status = 'AVAILABLE'
             AND t.status = 'PENDING'
             ORDER BY t.created_at DESC, o.id DESC`,
            [driverId]
        );

        return res.status(200).json({
            message: "New trips fetched successfully",
            trips: result.rows
        });

    } catch (error) {
        console.log("Get new trips error:", error);
        return res.status(500).json({ message: "Server error" });
    }
};

module.exports = { createOffer, respondToOffer, getDriverOffers, getNewTrips };