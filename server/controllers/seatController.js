const mongoose = require("mongoose");
const Seat = require("../models/Seat");
// Socket.io room emitter import karte hain.
const { emitSeatUpdated } = require("../utils/socketEmitter");

// Lock duration (5 minutes).
const LOCK_DURATION_MS = 5 * 60 * 1000;

// POST /api/seats/:seatId/lock — Atomic seat lock (race-condition safe).
const lockSeat = async (req, res) => {
  try {
    const { seatId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(seatId)) {
      return res.status(400).json({ success: false, message: "Invalid seatId" });
    }

    const now = new Date();
    const lockedUntil = new Date(now.getTime() + LOCK_DURATION_MS);

    // Sirf Available seats ya expired Locked seats ko atomically lock karte hain.
    const lockedSeat = await Seat.findOneAndUpdate(
      {
        _id: seatId,
        $or: [
          { status: "Available" },
          { status: "Locked", lockedUntil: { $lte: now } },
        ],
      },
      {
        $set: {
          status: "Locked",
          lockedBy: req.user.id,
          lockedUntil,
        },
      },
      { new: true }
    );

    if (!lockedSeat) {
      return res.status(409).json({
        success: false,
        message: "Seat abhi available nahi hai (already locked ya booked)",
      });
    }

    // DB lock success hone ke baad event room ke sab users ko live update bhejte hain.
    emitSeatUpdated(req, lockedSeat.eventId, {
      action: "LOCKED",
      eventId: lockedSeat.eventId,
      seatId: lockedSeat._id,
      seatNumber: lockedSeat.seatNumber,
      status: lockedSeat.status,
      lockedUntil: lockedSeat.lockedUntil,
    });

    return res.status(200).json({
      success: true,
      message: "Seat temporarily lock ho gayi",
      seat: lockedSeat,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Seat lock karne mein error aaya",
      error: err.message,
    });
  }
};

// POST /api/seats/:seatId/release — Locked seat ko manually release karta hai.
const releaseSeat = async (req, res) => {
  try {
    const { seatId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(seatId)) {
      return res.status(400).json({ success: false, message: "Invalid seatId" });
    }

    const seat = await Seat.findById(seatId);
    if (!seat) {
      return res.status(404).json({ success: false, message: "Seat nahi mili" });
    }

    if (seat.status === "Booked") {
      return res.status(400).json({
        success: false,
        message: "Booked seat direct release nahi ho sakti; booking cancel karo",
      });
    }

    // Sirf lock owner ya Admin/Organizer release kar sake.
    const isOwner = seat.lockedBy && String(seat.lockedBy) === String(req.user.id);
    const isStaff = ["Admin", "Organizer"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: "Is seat ko release karne ki permission nahi hai",
      });
    }

    const releasedSeat = await Seat.findOneAndUpdate(
      { _id: seatId, status: { $ne: "Booked" } },
      {
        $set: {
          status: "Available",
          lockedBy: null,
          lockedUntil: null,
        },
      },
      { new: true }
    );

    // Seat release hone ke baad event room mein live update bhejte hain.
    emitSeatUpdated(req, releasedSeat.eventId, {
      action: "AVAILABLE",
      eventId: releasedSeat.eventId,
      seatId: releasedSeat._id,
      seatNumber: releasedSeat.seatNumber,
      status: releasedSeat.status,
    });

    return res.status(200).json({
      success: true,
      message: "Seat release ho gayi",
      seat: releasedSeat,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Seat release karne mein error aaya",
      error: err.message,
    });
  }
};

module.exports = { lockSeat, releaseSeat };