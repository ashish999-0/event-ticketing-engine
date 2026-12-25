// Mongoose import karte hain taaki schema aur model define kar sakein.
const mongoose = require("mongoose");

// User collection ka schema define karte hain.
const userSchema = new mongoose.Schema(
  {
    // User ka full name.
    name: {
      // String type.
      type: String,
      // Mandatory field.
      required: true,
      // Leading/trailing spaces remove karta hai.
      trim: true,
    },
    // User ka email address (login aur uniqueness ke liye).
    email: {
      // String type.
      type: String,
      // Duplicate email prevent karne ke liye unique index.
      unique: true,
      // Save karne se pehle email ko lowercase mein convert karta hai.
      lowercase: true,
      // Mandatory field.
      required: true,
      // Extra spaces trim karta hai.
      trim: true,
    },
    // Bcrypt se hash kiya hua password (plain password kabhi store nahi karte).
    passwordHash: {
      // String type.
      type: String,
      // Mandatory field.
      required: true,
      // Extra spaces remove karta hai.
      trim: true,
    },
    // Role-based access control (RBAC) ke liye user ka role.
    role: {
      // String type.
      type: String,
      // Sirf ye teen roles allowed hain (Title Case).
      enum: ["Admin", "User", "Organizer"],
      // Default role naye user ke liye "User".
      default: "User",
    },
  },
  {
    // createdAt aur updatedAt timestamps automatically add karta hai.
    timestamps: true,
  }
);

// User model compile aur export karte hain.
module.exports = mongoose.model("User", userSchema);