// Mongoose import karte hain taaki MongoDB ObjectId ka format validate kar sakein.
const mongoose = require("mongoose");
// Event model import karte hain taaki events collection par DB operations kar sakein.
const Event = require("../models/Event");
// Seat model import karte hain taaki seats bulk-create aur fetch kar sakein.
const Seat = require("../models/Seat");

// Naya event banane aur uske saath seats generate karne wala controller.
const createEvent = async (req, res) => {
  // Async error handling ke liye try block start karte hain.
  try {
    // Request body se event ke saare zaroori fields destructure karte hain.
    const { title, description, venue, date, ticketPrice, totalSeats } = req.body;
    // Check karte hain ki mandatory fields missing ya null/undefined toh nahi hain.
    if (
      // Event ka title hona zaroori hai.
      !title ||
      // Event ka venue hona zaroori hai.
      !venue ||
      // Event ki date honi zaroori hai.
      !date ||
      // ticketPrice undefined nahi hona chahiye (0 valid ho sakta hai, isliye !ticketPrice nahi likha).
      ticketPrice === undefined ||
      // ticketPrice null nahi hona chahiye.
      ticketPrice === null ||
      // totalSeats undefined nahi hona chahiye.
      totalSeats === undefined ||
      // totalSeats null nahi hona chahiye.
      totalSeats === null
    ) {
      // Missing input ke liye 400 Bad Request return karte hain.
      return res.status(400).json({
        message: "Title, venue, date, ticketPrice, totalSeats are mandatory!",
      });
    }

    // ticketPrice ko number mein convert karte hain.
    const numericPrice = Number(ticketPrice);
    // totalSeats ko number mein convert karte hain.
    const numericSeats = Number(totalSeats);
    // Validate karte hain ki price aur seats valid positive numbers/integers hon.
    if (
      // Price NaN nahi hona chahiye.
      Number.isNaN(numericPrice) ||
      // Price negative nahi hona chahiye.
      numericPrice < 0 ||
      // Seats ek poora integer hona chahiye (e.g., 5, 5.5 nahi).
      !Number.isInteger(numericSeats) ||
      // Seats kam se kam 1 honi chahiye.
      numericSeats <= 0
    ) {
      // Invalid numeric input par 400 Bad Request bhejte hain.
      return res.status(400).json({
        message:
          "ticketPrice (>= 0) aur totalSeats (positive integer) valid hone chahiye!",
      });
    }

    // MongoDB mein naya Event document create karte hain aur organizerId logged-in user set karte hain.
    const event = await Event.create({
      // Event ka title.
      title,
      // Optional description.
      description,
      // Event venue.
      venue,
      // Event date.
      date,
      // Validated numeric price.
      ticketPrice: numericPrice,
      // Validated numeric total seats.
      totalSeats: numericSeats,
      // Token/auth middleware se aaya hua organizer ID.
      organizerId: req.user._id,
    });

    // Bulk insert ke liye seats documents ki empty array banate hain.
    const seatsToCreate = [];
    // 1 se totalSeats tak loop chala kar S1, S2, ... seat objects banate hain.
    for (let i = 1; i <= numericSeats; i++) {
      // Har seat object ko seatsToCreate array mein push karte hain.
      seatsToCreate.push({
        // Seat kis event ki hai uska reference ID.
        eventId: event._id,
        // Seat ka label jaise S1, S2, S3.
        seatNumber: `S${i}`,
        // Har seat ki price event ke ticketPrice ke barabar.
        price: numericPrice,
        // Shuru mein saari seats Available rehti hain.
        status: "Available",
      });
    }
    // Ek hi DB call mein saari seats MongoDB mein insert karte hain.
    await Seat.insertMany(seatsToCreate);
    // 201 Created ke saath success message aur created event return karte hain.
    return res.status(201).json({
      message: `Event ${event.title} and ${event.totalSeats} seats are successfully Created!`,
      // Created event object bhi bhejte hain taaki client/test tool mein _id mil sake.
      event,
    });
    // Koi runtime ya DB error aaye toh catch block mein aata hai.
  } catch (err) {
    // 500 Internal Server Error ke saath error message bhejte hain.
    return res.status(500).json({
      message: "Error in creating Event!",
      error: err.message,
    });
  }
};

// Saare events ki list return karne wala controller.
const getAllEvents = async (req, res) => {
  // Error handling ke liye try block.
  try {
    // Saare events fetch karte hain, organizer ka name/email populate karte hain, aur date ke hisaab se sort karte hain.
    const events = await Event.find()
      .populate("organizerId", "name email")
      .sort({ date: 1 });
    // 200 OK ke saath total count aur events array return karte hain.
    return res.status(200).json({ count: events.length, events });
    // Fetch mein koi error aaye toh catch block.
  } catch (err) {
    // 500 error response.
    return res.status(500).json({
      message: "Error in Getting Events!",
      error: err.message,
    });
  }
};

// Kisi ek event ki saari seats return karne wala controller.
const getEventSeats = async (req, res) => {
  // Error handling ke liye try block.
  try {
    // URL params (:id) se event ID nikalte hain.
    const { id } = req.params;
    // Agar ID valid MongoDB ObjectId nahi hai toh CastError (500) ke bajaye 400 bhejte hain.
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid Event Id!" });
    }
    // Check karte hain ki is ID ka event DB mein exist karta hai ya nahi.
    const existingEvent = await Event.findById(id);
    // Event na mile toh 404 Not Found return karte hain.
    if (!existingEvent) {
      return res.status(404).json({ message: "No Event Found By this id!" });
    }
    // Is eventId se judi saari seats DB se laate hain.
    const seats = await Seat.find({ eventId: id }).sort({ _id: 1 });
    // 200 OK ke saath eventId, seat count, aur seats array return karte hain.
    return res.status(200).json({
      eventId: id,
      count: seats.length,
      seats,
    });
    // Koi unexpected error aaye toh catch block.
  } catch (err) {
    // 500 error response.
    return res.status(500).json({
      message: "Error in getting Event Seats",
      error: err.message,
    });
  }
};

// Teeno controllers export karte hain taaki eventRoutes.js inhe routes ke saath attach kar sake.
module.exports = { createEvent, getAllEvents, getEventSeats };