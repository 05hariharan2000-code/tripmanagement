const express = require("express");
const router = express.Router();

const {
    createOffer,
    respondToOffer,
    getDriverOffers,
    getNewTrips 
} = require("../controllers/offerController");



router.post("/trips/:tripId/offers", createOffer);

router.patch("/offers/:offerId/respond", respondToOffer);

router.get("/drivers/:driverId/offers", getDriverOffers);

router.get("/drivers/:driverId/new-trips", getNewTrips);

module.exports = router;