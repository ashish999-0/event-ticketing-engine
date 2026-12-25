// Express import karte hain taaki modular router bana sakein.
const express = require("express");
// Naya router instance create karte hain.
const router = express.Router();
// Event controllers import karte hain.
const {
  createEvent,
  getAllEvents,
  getEventSeats,
} = require("../controllers/eventController");
// Auth aur role-based access control (RBAC) middlewares import karte hain.
const { protect, authorize } = require("../middleware/authMiddleware");

// Saare events ki public list fetch karne ka endpoint.
router.get("/", getAllEvents);
// Kisi ek event ki saari seats dekhne ka public endpoint.
router.get("/:id/seats", getEventSeats);
// Naya event banane ka endpoint — sirf logged-in Organizer ya Admin ke liye (separate role arguments).
router.post("/", protect, authorize("Organizer", "Admin"), createEvent);

// Router export karte hain taaki server.js mein mount ho sake.
module.exports = router;