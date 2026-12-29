# Trip Offer Management API

## Project Overview
A backend application to manage trip offers sent to drivers.

Drivers can receive trip offers and respond by accepting or rejecting them. The system maintains offer history and prevents multiple drivers from accepting the same trip.

## Technologies Used
- Node.js
- Express.js
- PostgreSQL
- pg
- dotenv

## Features
- Create new driver to the sql table.
- Create new trip to the sql table.
- Create trip offers for drivers.
- Accept or reject trip offers.
- Prevent duplicate offers for the same driver and trip.
- Allow only one driver to accept a trip.
- Prevent changing an already submitted response.
- View driver offer history.
- Filter offers by date.
- Pagination.
- Status-wise offer totals.

## Installation

1. Clone the repository.
2. Install dependencies:

```bash
npm install
```

3. Create a PostgreSQL database named `trip_management`.
4. Create the required tables: `drivers`, `trips`, and `offers`.
5. Add your database configuration to `.env`.

## Environment Variables

```env
PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=trip_management
DB_PASSWORD=your_password
DB_PORT=5432
```

## Run the Project

```bash
npm run dev
```

Server runs at:

`http://localhost:5000`

## API Endpoints

### 1. Create Trip Offer

`POST /trips/:tripId/offers`

Request body:

```json
{
  "driverId": 1
}
```

### 2. Respond to Trip Offer

`PATCH /offers/:offerId/respond`

Request body:

```json
{
  "status": "ACCEPTED"
}
```

Use `ACCEPTED` or `REJECTED`.

### 3. Get Driver Offer History

`GET /drivers/:driverId/offers`

Optional query parameters:

- `startDate`
- `endDate`
- `page`
- `limit`

Example:

`GET /drivers/1/offers?startDate=2026-12-25&endDate=2026-12-25&page=1&limit=5`

Returns offer history and totals grouped by status.