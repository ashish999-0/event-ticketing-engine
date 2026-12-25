// Express import karte hain taaki modular router bana sakein.
const express = require("express");
// Naya router instance create karte hain.
const router = express.Router();
// Auth middleware import karte hain taaki booking routes sirf logged-in users ke liye protected rahein.
const { protect } = require("../middleware/authMiddleware");
// Booking controllers import karte hain.
const {
  confirmBooking,
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");

// Logged-in user ki apni bookings dekhne ka endpoint.
router.get("/my", protect, getMyBookings);
// Locked seats ko confirm karke final booking banane ka endpoint.
router.post("/confirm", protect, confirmBooking);
// Kisi confirmed booking ko cancel karke seats release karne ka endpoint.
router.patch("/:bookingId/cancel", protect, cancelBooking);

// Router export karte hain taaki server.js mein mount ho sake.
module.exports = router;