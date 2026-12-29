SELECT current_database()

SELECT * FROM offers;

SELECT * FROM offers;

CREATE UNIQUE INDEX unique_accepted_trip
ON offers(trip_id)
WHERE status = 'ACCEPTED';

SELECT id, trip_id, driver_id, status
FROM offers;
SELECT * FROM drivers;

SELECT * FROM trips;

SELECT
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('drivers', 'trips', 'offers')
ORDER BY table_name, ordinal_position;


CREATE TABLE passengers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE trips
ADD COLUMN passenger_id INTEGER REFERENCES passengers(id);

SELECT * FROM drivers
SELECT current_database();

SELECT current_database();