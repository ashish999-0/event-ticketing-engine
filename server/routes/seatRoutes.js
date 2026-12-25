const express = require("express");
const router = express.Router();

// Seat lock/release controllers import karte hain.
const { lockSeat, releaseSeat } = require("../controllers/seatController");

// Seat locking aur releasing ke liye logged-in user (JWT) zaroori hai.
const { protect } = require("../middleware/authMiddleware");

// POST /api/seats/:seatId/lock — Atomic seat lock + Socket.io 'LOCKED' emit.
router.post("/:seatId/lock", protect, lockSeat);

// POST /api/seats/:seatId/release — Seat release + Socket.io 'AVAILABLE' emit.
router.post("/:seatId/release", protect, releaseSeat);

module.exports = router;