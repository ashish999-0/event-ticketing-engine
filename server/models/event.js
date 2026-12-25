// Mongoose import karte hain taaki schema aur model define kar sakein.
const mongoose = require("mongoose");

// Event collection ka schema define karte hain.
const eventSchema = new mongoose.Schema(
  {
    // Event ka naam / title.
    title: {
      // String type.
      type: String,
      // Mandatory field.
      required: true,
      // Leading/trailing spaces automatically remove karta hai.
      trim: true,
    },
    // Event ki optional description.
    description: {
      // String type.
      type: String,
      // Default empty string taaki null/undefined na rahe.
      default: "",
      // Extra spaces trim karta hai.
      trim: true,
    },
    // Event kahan ho raha hai (venue/hall).
    venue: {
      // String type.
      type: String,
      // Venue mandatory hai.
      required: true,
      // Spaces trim karta hai.
      trim: true,
    },
    // Event ki date aur time.
    date: {
      // Date type.
      type: Date,
      // Date mandatory hai.
      required: true,
    },
    // Ek ticket ki price.
    ticketPrice: {
      // Numeric value.
      type: Number,
      // Price mandatory hai.
      required: true,
      // 0 (free event) allowed hai, negative price nahi.
      min: 0,
    },
    // Event ki total seats.
    totalSeats: {
      // Numeric value.
      type: Number,
      // Total seats mandatory hain.
      required: true,
      // Kam se kam 1 seat honi chahiye.
      min: 1,
    },
    // Jis organizer ne event banaya uska User ObjectId.
    organizerId: {
      // ObjectId reference type.
      type: mongoose.Schema.Types.ObjectId,
      // 'User' model se populate karne ke liye ref.
      ref: "User",
      // Typo 'requied' fix karke 'required: true' kiya gaya hai.
      required: true,
    },
  },
  {
    // createdAt aur updatedAt timestamps automatically add karta hai.
    timestamps: true,
  }
);

// Upcoming events ki date-based sorting fast karne ke liye index.
eventSchema.index({ date: 1 });

// Event model compile aur export karte hain.
module.exports = mongoose.model("Event", eventSchema);