
const bcrypt = require("bcrypt");
const pool = require("../config/db");

const { createToken } = require("../middleware/auth");

const registerDriver = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const hashed = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO drivers (name, email, password_hash, status)
             VALUES ($1, $2, $3, 'OFFLINE')
             RETURNING id, name, email, status`,
            [name, email.toLowerCase(), hashed]
        );

        res.status(201).json({
            message: "Registered successfully",
            driver: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        if (error.code === "23505") {
            return res.status(409).json({ message: "Email already exists" });
        }

        res.status(500).json({ message: "Internal server error" });
    }
};


const loginDriver = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const result = await pool.query(
            "SELECT * FROM drivers WHERE LOWER(email) = LOWER($1)",
            [email]
        );

        const driver = result.rows[0];
        const isMatch = driver &&
            await bcrypt.compare(password, driver.password_hash || "");

        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const { password_hash, ...safeDriver } = driver;

                res.status(200).json({
            message: "Login successful",
            driver: safeDriver,
            token: createToken(safeDriver.id, "driver")
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
};
module.exports = { registerDriver, loginDriver };