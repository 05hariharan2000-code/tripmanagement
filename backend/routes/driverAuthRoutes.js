const express = require("express");
const router = express.Router();

const { registerDriver, loginDriver } = require("../controllers/driverAuthController");

router.post("/drivers/register", registerDriver);
router.post("/drivers/login", loginDriver);

module.exports = router;