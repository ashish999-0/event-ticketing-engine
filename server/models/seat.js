// Mongoose import karte hain taaki schema aur model define kar sakein.
const mongoose = require("mongoose");

// Seat collection ka schema define karte hain.
const seatSchema = new mongoose.Schema(
  {
    // Jis event ki seat hai uska ObjectId (casing 'eventId' rakha hai taaki controllers aur index se match kare).
    eventId: {
      // ObjectId reference type.
      type: mongoose.Schema.Types.ObjectId,
      // 'Event' model se populate karne ke liye ref.
      ref: "Event",
      // Har seat kisi na kisi event se judi honi chahiye.
      required: true,
    },
    // Seat ka label jaise "S1", "S2", "A1".
    seatNumber: {
      // String type.
      type: String,
      // Mandatory field.
      required: true,
      // Extra spaces remove karta hai.
      trim: true,
    },
    // Is seat ki price.
    price: {
      // Numeric value.
      type: Number,
      // Mandatory field.
      required: true,
      // 0 allowed hai, negative nahi.
      min: 0,
    },
    // Seat ka current lifecycle status.
    status: {
      // String enum.
      type: String,
      // Sirf ye teen states allowed hain.
      enum: ["Available", "Booked", "Locked"],
      // Nayi seat default mein Available hoti hai.
      default: "Available",
    },
    // Jis user ne seat temporarily lock ki hai uska User ObjectId.
    lockedBy: {
      // ObjectId reference type.
      type: mongoose.Schema.Types.ObjectId,
      // 'User' model ka ref.
      ref: "User",
      // Lock na ho toh null.
      default: null,
    },
    // Lock kab expire hoga uska timestamp.
    lockedUntil: {
      // Date type.
      type: Date,
      // Lock na ho toh null.
      default: null,
    },
    // Jis user ne seat final book kar li hai uska User ObjectId.
    bookedBy: {
      // ObjectId reference type.
      type: mongoose.Schema.Types.ObjectId,
      // 'User' model ka ref.
      ref: "User",
      // Book na ho toh null.
      default: null,
    },
  },
  {
    // createdAt aur updatedAt timestamps automatically add karta hai.
    timestamps: true,
  }
);

// Compound unique index: ek hi 'eventId' ke andar do seats ka 'seatNumber' same nahi ho sakta.
seatSchema.index({ eventId: 1, seatNumber: 1 }, { unique: true });

// Seat model compile aur export karte hain.
module.exports = mongoose.model("Seat", seatSchema);