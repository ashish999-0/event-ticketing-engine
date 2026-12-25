const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    // Event ka naam.
    title: {
      type: String,
      required: [true, "Title required hai"],
      trim: true,
    },
    // Optional event details.
    description: {
      type: String,
      trim: true,
      default: "",
    },
    // Venue / location.
    venue: {
      type: String,
      required: [true, "Venue required hai"],
      trim: true,
    },
    // Event date & time.
    date: {
      type: Date,
      required: [true, "Date required hai"],
    },
    // Bulk seat generation ke liye total seats count.
    totalSeats: {
      type: Number,
      required: [true, "totalSeats required hai"],
      min: [1, "totalSeats kam se kam 1 hona chahiye"],
    },
    // Base ticket price.
    ticketPrice: {
      type: Number,
      required: [true, "Price required hai"],
      min: [0, "Price negative nahi ho sakta"],
    },
    
    // Jis Organizer/Admin ne event banaya hai.
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Event", eventSchema);