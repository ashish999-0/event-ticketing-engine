// Mongoose import karte hain taaki schema aur model define kar sakein.
const mongoose = require("mongoose");

// Booking collection ka schema define karte hain.
const bookingSchema = new mongoose.Schema(
  {
    // Jis user ne booking ki uska MongoDB ObjectId (User model ka reference).
    userId: {
      // ObjectId type taaki relational reference ban sake.
      type: mongoose.Schema.Types.ObjectId,
      // 'User' model se populate karne ke liye ref.
      ref: "User",
      // Har booking kisi na kisi user ki honi chahiye.
      required: true,
    },
    // Jis event ki booking hai uska ObjectId (Event model ka reference).
    eventId: {
      // ObjectId type.
      type: mongoose.Schema.Types.ObjectId,
      // 'Event' model ka reference.
      ref: "Event",
      // Event ID mandatory hai.
      required: true,
    },
    // Is booking mein shamil saari seats ke ObjectIds ki array.
    seatIds: [
      {
        // Har element ek Seat ObjectId hoga.
        type: mongoose.Schema.Types.ObjectId,
        // 'Seat' model ka reference.
        ref: "Seat",
        // Seat reference mandatory hai.
        required: true,
      },
    ],
    // Booking ka total ticket amount.
    totalAmount: {
      // Numeric value.
      type: Number,
      // Total amount mandatory hai.
      required: true,
      // Free/0-rupee event ke liye 0 allow, negative nahi.
      min: 0,
    },
    // Booking ka current lifecycle status.
    status: {
      // String enum.
      type: String,
      // Sirf ye do values allowed hain.
      enum: ["Confirmed", "Cancelled"],
      // Nayi booking default mein Confirmed hoti hai.
      default: "Confirmed",
    },
    // Ticket verification / QR ke liye unique token.
    qrToken: {
      // String token.
      type: String,
      // Mandatory field.
      required: true,
      // Duplicate token prevent karne ke liye unique index.
      unique: true,
    },
  },
  {
    // createdAt aur updatedAt fields automatically add karta hai.
    timestamps: true,
  }
);

// 'getMyBookings' query (userId filter + latest-first sort) ko fast banane ke liye index.
bookingSchema.index({ userId: 1, createdAt: -1 });

// Booking model compile aur export karte hain.
module.exports = mongoose.model("Booking", bookingSchema);