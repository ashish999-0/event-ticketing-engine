// mongoose ObjectId validation ke liye.
const mongoose = require("mongoose");
const Event = require("../models/Event");
const Seat = require("../models/Seat");

// POST /api/events — Event banata hai aur uske seats bulk-generate karta hai.
const createEvent = async (req, res) => {
  try {
    const { title, description, venue, date, totalSeats, price, category } = req.body;

    if (!title || !venue || !date || !totalSeats || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "title, venue, date, totalSeats aur price required hain",
      });
    }

    const seatCount = Number(totalSeats);
    if (!Number.isInteger(seatCount) || seatCount <= 0) {
      return res.status(400).json({
        success: false,
        message: "totalSeats positive integer hona chahiye",
      });
    }

    const event = await Event.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : "",
      venue: String(venue).trim(),
      date: new Date(date),
      totalSeats: seatCount,
      price: Number(price),
      category: category || "General",
      organizerId: req.user.id,
    });

    // Event ke seats (S1, S2, ...) generate karte hain.
    const seatDocs = Array.from({ length: seatCount }, (_, idx) => ({
      eventId: event._id,
      seatNumber: `S${idx + 1}`,
      price: Number(price),
      status: "Available",
      lockedBy: null,
      lockedUntil: null,
      bookedBy: null,
    }));

    await Seat.insertMany(seatDocs);

    return res.status(201).json({
      success: true,
      message: "Event aur seats create ho gaye",
      event,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Event create karne mein error aaya",
      error: err.message,
    });
  }
};

// GET /api/events — Saare events list karta hai.
const getEvents = async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Events fetch karne mein error aaya",
      error: err.message,
    });
  }
};

// GET /api/events/:eventId — Single event details return karta hai.
const getEventById = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid eventId" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event nahi mila" });
    }

    return res.status(200).json({ success: true, event });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Event fetch karne mein error aaya",
      error: err.message,
    });
  }
};

// GET /api/events/:eventId/seats — Event ke saare seats (live map ke liye) return karta hai.
const getEventSeats = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid eventId" });
    }

    const seats = await Seat.find({ eventId }).sort({ seatNumber: 1 });
    return res.status(200).json({
      success: true,
      count: seats.length,
      seats,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Seats fetch karne mein error aaya",
      error: err.message,
    });
  }
};

module.exports = { createEvent, getEvents, getEventById, getEventSeats };