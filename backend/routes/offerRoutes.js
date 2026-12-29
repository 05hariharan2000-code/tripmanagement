const express = require("express");
const router = express.Router();
const { respondToOffer, getDriverOffers, getNewTrips } = require("../controllers/offerController");
const { requireRole, ownId, ownOffer } = require("../middleware/auth");

const driver = requireRole("driver");

router.patch("/offers/:offerId/respond", driver, ownOffer, respondToOffer);
router.get("/drivers/:driverId/offers", driver, ownId("driverId"), getDriverOffers);
router.get("/drivers/:driverId/new-trips", driver, ownId("driverId"), getNewTrips);

module.exports = router;