// Kisi specific event room mein 'seatUpdated' event safely broadcast karne ka helper.
const emitSeatUpdated = (req, eventId, payload) => {
  // Express app instance se Socket.io ('io') nikalte hain jo server.js mein app.set("io", io) se set hua tha.
  const io = req.app.get("io");

  // Guard clause: agar io missing hai ya eventId nahi mila toh server crash kiye bina return.
  if (!io || !eventId) return;

  // Sirf usi eventId room ke connected clients ko live update bhejte hain (baaki events ko spam nahi karte).
  io.to(String(eventId)).emit("seatUpdated", payload);
};

// Controllers (seatController.js, bookingController.js) mein reuse karne ke liye export karte hain.
module.exports = { emitSeatUpdated };