// 'http' Node.js ka built-in module hai — Express app ko raw HTTP server mein wrap karne ke liye.
const http = require("http");
// 'Server' class Socket.io se aati hai — real-time bidirectional connections ke liye.
const { Server } = require("socket.io");
// 'express' framework se REST API routes aur middlewares banate hain.
const express = require("express");
// 'mongoose' MongoDB Atlas connection aur schemas ke liye.
const mongoose = require("mongoose");
// 'dotenv' .env variables ko process.env mein load karta hai.
const dotenv = require("dotenv");
// 'cors' cross-origin requests allow karta hai.
const cors = require("cors");

// process.env use karne se pehle .env file ko load karte hain.
dotenv.config();

// Express application instance banate hain.
const app = express();

// Global middlewares: cross-origin requests aur JSON body parsing.
app.use(cors());
app.use(express.json());

// REST API routes mount karte hain (apne exact route filenames verify kar lena).
app.use("/api/auth", require("./routes/authorizationRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/seats", require("./routes/seatRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));

// Health-check endpoint — server aur routing zinda hai ya nahi check karne ke liye.
app.get("/api/health", (req, res) => {
  return res.status(200).json({
    status: "OK",
    message: "event-ticketing-backend is running good",
  });
});

// Express app ke upar raw HTTP server banate hain taaki Socket.io usse attach ho sake.
const httpServer = http.createServer(app);

// Socket.io server initialize karte hain aur allowed frontend origin/methods set karte hain.
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST", "PATCH"],
  },
});

// Controllers mein 'req.app.get("io")' ke zariye Socket.io access dene ke liye store karte hain.
app.set("io", io);

// Jab bhi koi client Socket.io se connect hota hai toh ye listener chalta hai.
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // Client kisi specific event ke room mein join karta hai taaki sirf usi event ke updates milein.
  socket.on("joinEvent", (eventId) => {
    if (!eventId) return;
    socket.join(String(eventId));
  });

  // Client event page chhodta hai toh room leave karta hai.
  socket.on("leaveEvent", (eventId) => {
    if (!eventId) return;
    socket.leave(String(eventId));
  });

  // Client disconnect hone par log print karte hain.
  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 5000;

// Pehle MongoDB Atlas connect karte hain, phir HTTP + Socket.io server start karte hain.
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    // 'app.listen' ke bajaye 'httpServer.listen' zaroori hai taaki WebSockets/Socket.io bhi listen karein.
    httpServer.listen(PORT, () => {
      console.log(`Server listening on Port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error: ", err.message);
    process.exit(1);
  });