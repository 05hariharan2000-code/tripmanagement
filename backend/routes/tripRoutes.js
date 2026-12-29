const express = require("express");
const router = express.Router();

const { addTrip, completeTrip, getTrip } = require("../controllers/tripController");

router.post("/trips", addTrip);
router.get("/trips/:tripId", getTrip);
router.patch("/trips/:tripId/complete", completeTrip);

module.exports = router;