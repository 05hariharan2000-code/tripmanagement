const express = require("express");
const router = express.Router();
const { addPassenger, loginPassenger, getCompletedTrips } = require("../controllers/passengerController");
const { requireRole, ownId } = require("../middleware/auth");

router.post("/passengers", addPassenger);
router.post("/passengers/login", loginPassenger);
router.get("/passengers/:passengerId/trips/completed",
    requireRole("passenger"), ownId("passengerId"), getCompletedTrips);

module.exports = router;