const jwt = require("jsonwebtoken");

const createToken = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1d" });

const requireRole = (role) => (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: "Please login" });
    }

    if (req.user.role !== role) {
        return res.status(403).json({ message: "Access denied" });
    }

    next();
};

module.exports = { createToken, requireRole };