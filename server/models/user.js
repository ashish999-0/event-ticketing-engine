// 'mongoose' schema aur model banane ke liye.
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    // User ka display name.
    name: {
      type: String,
      required: [true, "Name required hai"],
      trim: true,
    },
    // Login aur uniqueness ke liye email (lowercase + unique index).
    email: {
      type: String,
      required: [true, "Email required hai"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Hashed password; select: false se by-default queries mein leak nahi hota.
    password: {
      type: String,
      required: [true, "Password required hai"],
      minlength: [6, "Password kam se kam 6 characters ka hona chahiye"],
      select: false,
    },
    // RBAC role — authMiddleware ke authorize() ke saath match karta hai.
    role: {
      type: String,
      enum: ["User", "Organizer", "Admin"],
      default: "User",
    },
  },
  {
    // createdAt aur updatedAt automatically add karta hai.
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);