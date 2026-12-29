const express = require("express");
const router = express.Router();

const { addDriver, getDrivers,updateDriverStatus,getActiveTrip } = require("../controllers/driverController");

router.post("/drivers", addDriver);
router.get("/drivers", getDrivers);
router.patch("/drivers/:driverId/status", updateDriverStatus);
router.get("/drivers/:driverId/active-trip", getActiveTrip);


module.exports = router;