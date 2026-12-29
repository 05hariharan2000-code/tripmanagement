const express = require("express");
const router = express.Router();
const { addTrip, completeTrip, getTrip } = require("../controllers/tripController");
const { requireRole, ownTrip, ownAcceptedTrip } = require("../middleware/auth");

// a passenger can only book for themselves
const useOwnId = (req, res, next) => {
    req.body.passenger_id = req.user.id;
    next();
};

router.post("/trips", requireRole("passenger"), useOwnId, addTrip);
router.get("/trips/:tripId", requireRole("passenger"), ownTrip, getTrip);
router.patch("/trips/:tripId/complete", requireRole("driver"), ownAcceptedTrip, completeTrip);

module.exports = router;