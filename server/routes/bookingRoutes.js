const express = require("express");
const router = express.Router();

// Booking lifecycle controllers import karte hain.
const {
  confirmBooking,
  cancelBooking,
  getMyBookings,
} = require("../controllers/bookingController");

// Booking routes ke liye JWT authentication zaroori hai.
const { protect } = require("../middleware/authMiddleware");

// GET /api/bookings/my — Logged-in user ki apni bookings list karta hai.
// Note: '/my' ko '/:bookingId' se pehle rakhna zaroori hai taaki Express 'my' ko ID na samjhe.
router.get("/my", protect, getMyBookings);

// POST /api/bookings/confirm — Locked seats ko Booked mein convert + Socket.io 'BOOKED' emit.
router.post("/confirm", protect, confirmBooking);

// PATCH /api/bookings/:bookingId/cancel — Booking cancel + seats Available + 'CANCELLED' emit.
router.patch("/:bookingId/cancel", protect, cancelBooking);

module.exports = router;