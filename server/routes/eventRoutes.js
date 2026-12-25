const express = require("express");
const router = express.Router();

// Event controller functions import karte hain.
const {
  createEvent,
  getEvents,
  getEventById,
  getEventSeats,
} = require("../controllers/eventController");

// JWT authentication aur RBAC authorization middlewares.
const { protect, authorize } = require("../middleware/authMiddleware");

// GET /api/events — Saare events list karta hai (public).
router.get("/", getEvents);

// GET /api/events/:eventId — Single event details return karta hai (public).
router.get("/:eventId", getEventById);

// GET /api/events/:eventId/seats — Event ke seats aur unka live status return karta hai.
router.get("/:eventId/seats", getEventSeats);

// POST /api/events — Sirf Organizer ya Admin naya event + seats create kar sakta hai.
router.post("/", protect, authorize("Organizer", "Admin"), createEvent);

module.exports = router;