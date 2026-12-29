const pool = require("../config/db");
const { sendTripNotification, notifyTripTaken, getConnectedDriverIds } = require("../config/socket");

const RESPONSE_SECONDS = 30;

const dispatchTrip = async (tripId) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(1)");

        const tripResult = await client.query(
            `SELECT t.*, p.name AS passenger_name
             FROM trips t JOIN passengers p ON p.id = t.passenger_id
             WHERE t.id = $1 AND t.status = 'PENDING'
             FOR UPDATE OF t`,
            [tripId]
        );
        const trip = tripResult.rows[0];

        const driverResult = await client.query(
            `SELECT d.id FROM drivers d
             WHERE d.status = 'AVAILABLE'
             AND d.id = ANY($2::int[])
             AND NOT EXISTS (SELECT 1 FROM offers o
                             WHERE o.trip_id = $1 AND o.status = 'PENDING')
             AND NOT EXISTS (SELECT 1 FROM offers o
                             WHERE o.driver_id = d.id AND o.trip_id = $1)
             AND NOT EXISTS (SELECT 1 FROM offers o
                             WHERE o.driver_id = d.id AND o.status = 'PENDING')
             ORDER BY d.id LIMIT 1`,
            [tripId, getConnectedDriverIds()]
        );
        const driver = driverResult.rows[0];

        if (!trip || !driver) {
            await client.query("COMMIT");
            return;
        }

        const offer = await client.query(
            "INSERT INTO offers (trip_id, driver_id) VALUES ($1, $2) RETURNING id",
            [trip.id, driver.id]
        );
        await client.query("COMMIT");

        sendTripNotification(driver.id, { ...trip, trip_id: trip.id, offer_id: offer.rows[0].id });

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        console.error("Dispatch error:", error);
    } finally {
        client.release();
    }
};

const checkTrips = async () => {
    try {
        const expired = await pool.query(
            `UPDATE offers o
             SET status = 'REJECTED', responded_at = CURRENT_TIMESTAMP
             FROM drivers d
             WHERE d.id = o.driver_id AND o.status = 'PENDING'
             AND (o.created_at < NOW() - make_interval(secs => $1)
                  OR d.status <> 'AVAILABLE')
             RETURNING o.trip_id`,
            [RESPONSE_SECONDS]
        );
        expired.rows.forEach((offer) => notifyTripTaken(offer.trip_id));

        const waiting = await pool.query(
            `SELECT id FROM trips
             WHERE status = 'PENDING' AND created_at > NOW() - INTERVAL '30 minutes'
             ORDER BY created_at, id`
        );
        for (const trip of waiting.rows) 
            await dispatchTrip(trip.id);

    } catch (error) {
        console.error("Check trips error:", error);
    }
};

const startDispatcher = () => setInterval(checkTrips, 5000);

module.exports = { dispatchTrip, startDispatcher };