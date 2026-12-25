const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    // Kis event ki seat hai.
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    // Seat label (jaise S1, S2, ...).
    seatNumber: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Booking lifecycle state: Available -> Locked -> Booked (cancel/release pe Available).
    status: {
      type: String,
      enum: ["Available", "Locked", "Booked"],
      default: "Available",
    },
    // Temporary lock kis user ne lagaya hai.
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // Lock expiry timestamp (atomic lock query isse check karti hai).
    lockedUntil: {
      type: Date,
      default: null,
    },
    // Final booking kis user ki hai.
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Ek event ke andar duplicate seatNumber prevent karne ke liye compound unique index.
seatSchema.index({ eventId: 1, seatNumber: 1 }, { unique: true });

module.exports = mongoose.model("Seat", seatSchema);