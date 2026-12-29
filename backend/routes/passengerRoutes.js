const express = require("express");
const router = express.Router();

const { addPassenger, getCompletedTrips } = require("../controllers/passengerController");

router.post("/passengers", addPassenger);
router.get("/passengers/:passengerId/trips/completed", getCompletedTrips);

module.exports = router;