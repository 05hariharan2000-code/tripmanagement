const express = require("express");
const router = express.Router();

const { addPassenger, getCompletedTrips,loginPassenger } = require("../controllers/passengerController");

router.post("/passengers", addPassenger);
router.get("/passengers/:passengerId/trips/completed", getCompletedTrips);
router.post("/passengers/login", loginPassenger);

module.exports = router;