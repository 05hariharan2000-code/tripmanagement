const express = require("express");
const router = express.Router();
const { getDrivers, updateDriverStatus, getActiveTrip } = require("../controllers/driverController");
const { requireRole, ownId } = require("../middleware/auth");

const driver = requireRole("driver");

router.get("/drivers", driver, getDrivers);
router.patch("/drivers/:driverId/status", driver, ownId("driverId"), updateDriverStatus);
router.get("/drivers/:driverId/active-trip", driver, ownId("driverId"), getActiveTrip);

module.exports = router;