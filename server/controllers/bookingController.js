const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Seat = require("../models/Seat");
// Socket.io room emitter import karte hain.
const { emitSeatUpdated } = require("../utils/socketEmitter");

// POST /api/bookings/confirm — Locked seats ko atomically Booked mein convert karta hai.
const confirmBooking = async (req, res) => {
  try {
    const { eventId, seatIds } = req.body;

    if (!mongoose.Types.ObjectId.isValid(eventId) || !Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Valid eventId aur non-empty seatIds array required hai",
      });
    }

    const uniqueSeatIds = [...new Set(seatIds.map(String))];
    const now = new Date();

    // Verify all requested seats are currently Locked by this user (and not expired).
    const seats = await Seat.find({
      _id: { $in: uniqueSeatIds },
      eventId,
    });

    if (seats.length !== uniqueSeatIds.length) {
      return res.status(404).json({
        success: false,
        message: "Kuch seats is event mein nahi mili",
      });
    }

    const invalidSeat = seats.find(
      (s) =>
        s.status !== "Locked" ||
        String(s.lockedBy) !== String(req.user.id) ||
        !s.lockedUntil ||
        new Date(s.lockedUntil) <= now
    );

    if (invalidSeat) {
      return res.status(409).json({
        success: false,
        message: `Seat ${invalidSeat.seatNumber} aapke naam par active lock mein nahi hai`,
      });
    }

    // Atomic conditional update taaki double booking na ho.
    const updateResult = await Seat.updateMany(
      {
        _id: { $in: uniqueSeatIds },
        eventId,
        status: "Locked",
        lockedBy: req.user.id,
        lockedUntil: { $gt: now },
      },
      {
        $set: {
          status: "Booked",
          bookedBy: req.user.id,
          lockedBy: null,
          lockedUntil: null,
        },
      }
    );

    if (updateResult.modifiedCount !== uniqueSeatIds.length) {
      return res.status(409).json({
        success: false,
        message: "Booking conflict aaya; seats dobara lock karke try karo",
      });
    }

    const totalAmount = seats.reduce((sum, s) => sum + Number(s.price || 0), 0);

    const booking = await Booking.create({
      userId: req.user.id,
      eventId,
      seatIds: uniqueSeatIds,
      totalAmount,
      status: "Confirmed",
    });

    // Seats Booked hone ke baad event room ke sab users ko live update bhejte hain.
    emitSeatUpdated(req, eventId, {
      action: "BOOKED",
      eventId,
      seatIds: uniqueSeatIds,
      status: "Booked",
      bookingId: booking._id,
    });

    return res.status(201).json({
      success: true,
      message: "Booking confirmed",
      booking,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Booking confirm karne mein error aaya",
      error: err.message,
    });
  }
};

// PATCH /api/bookings/:bookingId/cancel — Booking cancel karke seats ko Available karta hai.
const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Invalid bookingId" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking nahi mili" });
    }

    const isOwner = String(booking.userId) === String(req.user.id);
    const isStaff = ["Admin", "Organizer"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: "Is booking ko cancel karne ki permission nahi hai",
      });
    }

    if (booking.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Booking pehle se cancelled hai",
      });
    }

    booking.status = "Cancelled";
    await booking.save();

    // Associated seats ko wapas Available karte hain.
    await Seat.updateMany(
      { _id: { $in: booking.seatIds }, eventId: booking.eventId },
      {
        $set: {
          status: "Available",
          bookedBy: null,
          lockedBy: null,
          lockedUntil: null,
        },
      }
    );

    // Booking cancel aur seats release hone ke baad event room ko live update bhejte hain.
    emitSeatUpdated(req, booking.eventId, {
      action: "CANCELLED",
      eventId: booking.eventId,
      seatIds: booking.seatIds,
      status: "Available",
      bookingId: booking._id,
    });

    return res.status(200).json({
      success: true,
      message: "Booking cancelled aur seats available ho gayi",
      booking,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Booking cancel karne mein error aaya",
      error: err.message,
    });
  }
};

// GET /api/bookings/my — Current user ki bookings return karta hai.
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id })
      .populate("eventId", "title date venue")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Bookings fetch karne mein error aaya",
      error: err.message,
    });
  }
};

module.exports = { confirmBooking, cancelBooking, getMyBookings };