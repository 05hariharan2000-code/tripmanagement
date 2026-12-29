CREATE TABLE drivers (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

SELECT * FROM drivers;

CREATE TABLE trips(
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 trip_code varchar(50) UNIQUE NOT null,
 pickup_location varchar(150) NOT NULL,
 destination VARCHAR(150) not NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

)

SELECT * FROM trips;

CREATE TABLE offers (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    trip_id INTEGER NOT NULL,
    driver_id INTEGER NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP,

    CONSTRAINT fk_trip
        FOREIGN KEY (trip_id)
        REFERENCES trips(id),

    CONSTRAINT fk_driver
        FOREIGN KEY (driver_id)
        REFERENCES drivers(id),

    CONSTRAINT unique_trip_driver
        UNIQUE (trip_id, driver_id),

    CONSTRAINT valid_status
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED'))
);

SELECT * FROM offers

INSERT INTO drivers (name,email)
VALUES
('hari','hari@cab.com'),
('peter','peter@cab.com'),
('rahul','rahul@cab.com');

SELECT * FROM drivers

INSERT INTO trips (trip_code,pickup_location,destination)
VALUES
('TRIP-101','Coimbatore','Chennai'),
('TRIP-102','Chennai','Bangalore'),
('TRIP-103','Madurai','Coimbatore'),
('TRIP-104','Erode','Salem'),
('TRIP-105','Chennai','tripur');

SELECT * FROM trips

SELECT * FROM offers;

SELECT * FROM drivers;
