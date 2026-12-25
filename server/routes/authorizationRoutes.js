// Express router instance banate hain authentication endpoints ke liye.
const express = require("express");
const router = express.Router();

// Auth controller functions import karte hain.
const { register, login } = require("../controllers/authorizationController");

// POST /api/auth/register — Naya user/organizer account banata hai.
router.post("/register", register);

// POST /api/auth/login — Credentials verify karke JWT token return karta hai.
router.post("/login", login);

module.exports = router;