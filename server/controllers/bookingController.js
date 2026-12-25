// Mongoose import karte hain taaki MongoDB ObjectId ka format validate kar sakein.
const mongoose = require("mongoose");
// Node.js ka built-in crypto module — unique ticket/QR token generate karne ke liye.
const crypto = require("crypto");
// Booking aur Seat models import karte hain taaki DB queries chala sakein.
const Booking = require("../models/Booking");
const Seat = require("../models/Seat");

// Locked seats ko final 'Booked' state mein badal kar booking confirm karne ka controller.
const confirmBooking = async (req, res) => {
  try {
    // Request body se eventId aur un seats ki IDs nikalte hain jo user ne lock ki thi.
    const { eventId, seatIds } = req.body;

    // Check karte hain ki eventId ho aur seatIds ek non-empty array ho.
    if (!eventId || !Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({
        message: "eventId aur seatIds (array) zaroori hain",
      });
    }

    // Agar eventId valid ObjectId nahi hai toh CastError (500) ke bajaye 400 bhejte hain.
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: "Invalid eventId" });
    }

    // Duplicate seatIds hata kar unique string IDs ki array banate hain.
    const uniqueSeatIds = [...new Set(seatIds.map((id) => String(id)))];
    // Check karte hain ki array ke andar koi bhi seatId invalid format ka toh nahi hai.
    const hasInvalidSeatId = uniqueSeatIds.some(
      (id) => !mongoose.Types.ObjectId.isValid(id)
    );
    // Invalid seatId milne par 400 Bad Request return karte hain.
    if (hasInvalidSeatId) {
      return res.status(400).json({ message: "Invalid seatId in seatIds" });
    }

    // Current time lete hain taaki lock expire hua ya nahi wo check kar sakein.
    const now = new Date();

    // Verify karte hain ki saari seats isi event ki hon, Locked hon, isi user ki hon, aur lock expire na hua ho.
    const seats = await Seat.find({
      _id: { $in: uniqueSeatIds },
      eventId,
      status: "Locked",
      lockedBy: req.user._id,
      lockedUntil: { $gt: now },
    });

    // Agar jitni unique seats maangi gayi thi utni valid locked seats nahi mili toh 409 Conflict.
    if (seats.length !== uniqueSeatIds.length) {
      return res.status(409).json({
        message:
          "Kuch seats ka lock expire ho gaya hai, duplicate hain, ya tumhare naam se lock nahi hain",
      });
    }

    // Saari seats ki price jod kar totalAmount calculate karte hain.
    const totalAmount = seats.reduce((sum, seat) => sum + seat.price, 0);

    // Dubara expiry check ke saath seats ko Booked mark karte hain aur lock fields clear karte hain.
    const seatUpdateResult = await Seat.updateMany(
      {
        _id: { $in: uniqueSeatIds },
        eventId,
        status: "Locked",
        lockedBy: req.user._id,
        lockedUntil: { $gt: new Date() },
      },
      {
        $set: {
          status: "Booked",
          bookedBy: req.user._id,
          lockedBy: null,
          lockedUntil: null,
        },
      }
    );

    // Agar find aur updateMany ke beech kisi seat ka lock expire ho gaya toh 409 return karte hain.
    if (seatUpdateResult.modifiedCount !== uniqueSeatIds.length) {
      return res.status(409).json({
        message: "Seat lock expire ho gaya ya state change ho gayi, dobara try karo",
      });
    }

    // 16 random bytes ko hex mein badal kar unique QR/ticket token banate hain.
    const qrToken = crypto.randomBytes(16).toString("hex");

    // Naya Confirmed Booking document MongoDB mein save karte hain.
    const booking = await Booking.create({
      userId: req.user._id,
      eventId,
      seatIds: uniqueSeatIds,
      totalAmount,
      status: "Confirmed",
      qrToken,
    });

    // 201 Created response ke saath booking details bhej dete hain.
    return res.status(201).json({
      message: "Booking confirm ho gayi",
      booking,
    });
  } catch (error) {
    // Koi unexpected error aaye toh console mein log karo aur 500 bhejo.
    console.error("Confirm booking error:", error);
    return res.status(500).json({
      message: "Booking confirm karne mein error aaya",
      error: error.message,
    });
  }
};

// Logged-in user ki saari bookings fetch karne ka controller.
const getMyBookings = async (req, res) => {
  try {
    // Sirf req.user._id ki bookings laate hain, event/seat details populate karte hain, aur latest pehle rakhte hain.
    const bookings = await Booking.find({ userId: req.user._id })
      .populate("eventId", "title venue date")
      .populate("seatIds", "seatNumber price")
      .sort({ createdAt: -1 });

    // 200 OK ke saath count aur bookings array bhejte hain.
    return res.status(200).json({
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    // Fetch mein error aaye toh 500 return karte hain.
    return res.status(500).json({
      message: "Bookings fetch karne mein error aaya",
      error: error.message,
    });
  }
};

// Confirmed booking cancel karke uski seats ko wapas Available karne ka controller.
const cancelBooking = async (req, res) => {
  try {
    // URL params se bookingId nikalte hain.
    const { bookingId } = req.params;

    // BookingId missing ya invalid ObjectId ho toh 400 Bad Request.
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ message: "Valid Booking Id missing!" });
    }

    // DB mein booking dhundhte hain.
    const existingBooking = await Booking.findById(bookingId);
    // Booking na mile toh 404 Not Found.
    if (!existingBooking) {
      return res.status(404).json({ message: "Not Found!" });
    }

    // Ownership check — kisi aur user ki booking cancel na ho paaye (403 Forbidden).
    if (existingBooking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Agar booking pehle se Cancelled hai toh dobara cancel mat karo (400 Bad Request).
    if (existingBooking.status === "Cancelled") {
      return res.status(400).json({
        message: "Bad Request : Booking already Cancelled",
      });
    }

    // Atomically Confirmed booking ko Cancelled update karte hain aur updated doc lete hain.
    const booking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        status: "Confirmed",
        userId: req.user._id,
      },
      {
        $set: {
          status: "Cancelled",
        },
      },
      {
        new: true,
      }
    );

    // Race condition ki wajah se update na ho paaye toh 409 Conflict.
    if (!booking) {
      return res.status(409).json({
        message: "Booking could not be cancelled!",
      });
    }

    // Is booking ki Booked seats ko wapas Available karte hain aur owner/lock fields saaf karte hain.
    await Seat.updateMany(
      {
        _id: { $in: booking.seatIds },
        status: "Booked",
        bookedBy: req.user._id,
      },
      {
        $set: {
          status: "Available",
          bookedBy: null,
          lockedBy: null,
          lockedUntil: null,
        },
      }
    );

    // Cancellation successful hone par 200 OK return karte hain.
    return res.status(200).json({
      message: "Booking Cancelled successfully",
      booking,
    });
  } catch (err) {
    // Unexpected crash/error aaye toh log aur 500 response.
    console.error("Cancel booking error:", err);
    return res.status(500).json({
      message: "Error in Cancelling Booking!",
      error: err.message,
    });
  }
};

// Teeno controllers export karte hain taaki bookingRoutes.js inhe use kar sake.
module.exports = { confirmBooking, getMyBookings, cancelBooking };