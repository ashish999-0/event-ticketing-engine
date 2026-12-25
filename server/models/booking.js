const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    // Booking karne wala user.
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Kis event ki booking hai.
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    // Book ki gayi seats ki IDs.
    seatIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Seat",
        required: true,
      },
    ],
    // Total booking amount.
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    // Booking state.
    status: {
      type: String,
      enum: ["Confirmed", "Cancelled"],
      default: "Confirmed",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);