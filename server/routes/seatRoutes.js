// Express import karte hain taaki modular router bana sakein.
const express = require("express");
// Naya router instance create karte hain.
const router = express.Router();
// Auth middleware import karte hain taaki seat lock/release sirf logged-in users kar sakein.
const { protect } = require("../middleware/authMiddleware");
// Seat lock aur release controllers import karte hain.
const { lockSeat, releaseSeat } = require("../controllers/seatController");

// Seat lock aur release dono ke liye login zaroori hai ('protect').
router.post("/:seatId/lock", protect, lockSeat);
// Locked seat ko wapas Available karne ka endpoint.
router.post("/:seatId/release", protect, releaseSeat);

// Router export karte hain taaki server.js mein mount ho sake.
module.exports = router;