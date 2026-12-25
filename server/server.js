// 'require("express")' Express framework ko load karta hai taaki hum server aur API routes bana sakein.
const express = require("express");
// 'mongoose' ko import karte hain — ye Node.js aur MongoDB ke beech connection aur schema ka kaam karta hai.
const mongoose = require("mongoose");
// 'dotenv' package load karta hai taaki .env file ke secrets (jaise MONGO_URI) code mein safely read ho sakein.
const dotenv = require("dotenv");
// 'cors' (Cross-Origin Resource Sharing) allow karta hai ki tumhara React frontend is backend API ko call kar sake.
const cors = require("cors");

// 'dotenv.config()' .env file ke variables ko padh kar 'process.env' mein daal deta hai (process.env use karne se pehle).
dotenv.config();

// Express application instance ('app') banate hain jis par middlewares aur routes register honge.
const app = express();

// Har incoming request par CORS enable karta hai.
app.use(cors());

// Incoming JSON request body ko parse karke 'req.body' mein attach karta hai.
app.use(express.json());

// '/api/auth' ke saare routes jodte hain (agar file ka naam authRoutes.js hai toh './routes/authRoutes' rakho).
app.use("/api/auth", require("./routes/authorizationRoutes"));
// '/api/events' ke saare routes ko Express app se jodte hain.
app.use("/api/events", require("./routes/eventRoutes"));
// '/api/seats' ke saare endpoints app mein jodte hain.
app.use("/api/seats", require("./routes/seatRoutes"));
// '/api/bookings' routes ko Express app se jodte hain.
app.use("/api/bookings", require("./routes/bookingRoutes"));

// Health-check endpoint: server zinda hai ya nahi, yeh verify karne ke liye.
app.get("/api/health", (req, res) => {
  // 'req' mein request details aur 'res' se response bhejte hain; 200 (OK) ke saath JSON status return hota hai.
  return res.status(200).json({
    status: "OK",
    message: "event-ticketing-backend is running good",
  });
});

// Env se PORT leta hai, warna fallback 5000 use karta hai.
const PORT = process.env.PORT || 5000;

// MongoDB Atlas se async connection shuru karta hai aur Promise return karta hai.
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    // DB connect hone par log print karta hai.
    console.log("Connected to MongoDB");
    // HTTP server start karke PORT par incoming requests sunna shuru karta hai.
    app.listen(PORT, () => {
      console.log(`Server listening on Port ${PORT}`);
    });
  })
  .catch((err) => {
    // Connection error aane par detail log karke process ko exit code 1 ke saath band karta hai.
    console.error("MongoDB connection error: ", err.message);
    process.exit(1);
  });