// Mongoose import karte hain taaki MongoDB ObjectId ka format validate kar sakein.
const mongoose = require("mongoose");
// 'Seat' model import karte hain taaki MongoDB ke 'seats' collection par query chala sakein.
const Seat = require("../models/Seat");

// Ye function kisi seat ko 10 minute ke liye temporarily lock karta hai (double-booking rokne ke liye).
const lockSeat = async (req, res) => {
  // 'try' ke andar main logic chalta hai; koi crash/DB error aaye toh 'catch' pakad lega.
  try {
    // URL se seat ki ID nikalte hain (jaise /api/seats/123/lock mein seatId = "123").
    const { seatId } = req.params;

    // Galat ID format par CastError (500) ke bajaye clean 400 Bad Request bhejte hain.
    if (!seatId || !mongoose.Types.ObjectId.isValid(seatId)) {
      return res.status(400).json({ message: "Valid seatId zaroori hai" });
    }

    // Abhi ka exact time lete hain (lock expire hua ya nahi, check karne ke liye).
    const now = new Date();
    // 10 minute ko milliseconds mein badalte hain (10 min * 60 sec * 1000 ms).
    const lockDurationMs = 10 * 60 * 1000;
    // Lock kab khatam hoga — abhi ke time mein 10 min jod kar naya Date banate hain.
    const lockedUntil = new Date(now.getTime() + lockDurationMs);

    // 'findOneAndUpdate' ek hi atomic step mein check + update karta hai (race condition se bachata hai).
    const lockedSeat = await Seat.findOneAndUpdate(
      // --- FILTER PART (kaunsi seat lock karni hai) ---
      {
        // Sirf wahi seat jiski ID match kare.
        _id: seatId,
        // '$or' matlab in dono mein se koi ek condition true honi chahiye:
        $or: [
          // Condition 1: Seat bilkul khali ho.
          { status: "Available" },
          // Condition 2: Seat pehle lock thi, par 10 min (lockedUntil) beet chuke hain ('$lt' = less than).
          { status: "Locked", lockedUntil: { $lt: now } },
        ],
      },
      // --- UPDATE PART (agar match mili toh kya badalna hai) ---
      {
        // '$set' se seat ki fields update karte hain.
        $set: {
          // Status ko "Locked" kar do taaki koi aur na le sake.
          status: "Locked",
          // Kis user ne lock kiya — 'authMiddleware' ne 'req.user' mein daala tha.
          lockedBy: req.user._id,
          // Kab tak lock rahega wo time save karo.
          lockedUntil,
        },
      },
      // --- OPTIONS PART ---
      {
        // 'new: true' se update hone ke baad wala fresh seat document wapas milta hai.
        new: true,
        // 'runValidators: true' se Seat schema ke rules (enum, required, etc.) check hote hain.
        runValidators: true,
      }
    );

    // Agar 'lockedSeat' null/falsy aaya, matlab lock nahi lag paaya (ya seat hi nahi hai).
    if (!lockedSeat) {
      // Check karte hain ki seat DB mein exist karti bhi hai ya nahi.
      const existingSeat = await Seat.findById(seatId);
      // Agar seat hi nahi mili toh 404 (Not Found) bhej do.
      if (!existingSeat) {
        return res.status(404).json({ message: "Seat nahi mili" });
      }
      // Seat hai par kisi aur ne lock/book kar rakhi hai, isliye 409 (Conflict) bhej do.
      return res.status(409).json({
        message: "Seat abhi kisi aur ne lock ya book kar rakhi hai",
        status: existingSeat.status,
        lockedUntil: existingSeat.lockedUntil,
      });
    }

    // Sab sahi raha toh 200 (OK) ke saath lock hui seat ka data bhej do.
    return res.status(200).json({
      message: "Seat 10 minutes ke liye lock ho gayi",
      seat: lockedSeat,
    });
  } catch (error) {
    // Terminal mein error ki detail print karte hain debugging ke liye.
    console.error("Lock seat error:", error);
    // Client ko 500 (Internal Server Error) bhejte hain.
    return res
      .status(500)
      .json({ message: "Seat lock karne mein error aaya", error: error.message });
  }
};

// Ye function user ko apni locked seat cancel/release karne deta hai.
const releaseSeat = async (req, res) => {
  // Error handling ke liye try block.
  try {
    // URL se seatId nikalte hain.
    const { seatId } = req.params;

    // Galat seatId format par 400 Bad Request.
    if (!seatId || !mongoose.Types.ObjectId.isValid(seatId)) {
      return res.status(400).json({ message: "Valid seatId zaroori hai" });
    }

    // Sirf tab unlock karo jab seat 'Locked' ho aur 'lockedBy' current user hi ho.
    const releasedSeat = await Seat.findOneAndUpdate(
      {
        // Matching seat ID.
        _id: seatId,
        // Sirf locked seat hi release ho sakti hai (Booked seat nahi).
        status: "Locked",
        // Koi doosra user kisi aur ki locked seat release na kar de.
        lockedBy: req.user._id,
      },
      {
        // Seat ko wapas khali state mein laate hain.
        $set: {
          status: "Available",
          lockedBy: null,
          lockedUntil: null,
        },
      },
      // Updated document return karo.
      { new: true }
    );

    // Agar koi seat update nahi hui toh exact reason check karte hain.
    if (!releasedSeat) {
      // Seat DB mein hai ya nahi, verify karte hain.
      const existingSeat = await Seat.findById(seatId);
      if (!existingSeat) {
        return res.status(404).json({ message: "Seat nahi mili" });
      }
      // Seat kisi aur user ke naam se locked hai toh 403 Forbidden.
      if (
        existingSeat.status === "Locked" &&
        existingSeat.lockedBy &&
        existingSeat.lockedBy.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({
          message: "Ye seat tumhare naam se lock nahi hai",
        });
      }
      // Baaki cases (jaise Booked ya pehle se Available) mein 409 Conflict.
      return res.status(409).json({
        message: "Seat release nahi ho sakti",
        status: existingSeat.status,
      });
    }

    // Success response (200 OK).
    return res.status(200).json({
      message: "Seat release ho gayi aur ab AVAILABLE hai",
      seat: releasedSeat,
    });
  } catch (error) {
    // Error log aur 500 response.
    console.error("Release seat error:", error);
    return res
      .status(500)
      .json({ message: "Seat release karne mein error aaya", error: error.message });
  }
};

// Dono functions export karte hain taaki 'seatRoutes.js' inhe use kar sake.
module.exports = { lockSeat, releaseSeat };