// 'bcryptjs' password ko hash aur compare karne ke liye.
const bcrypt = require("bcryptjs");
// 'jsonwebtoken' stateless JWT auth tokens sign karne ke liye.
const jwt = require("jsonwebtoken");
// User Mongoose model import karte hain.
const User = require("../models/User");

// Helper: userId aur role ke saath JWT generate karta hai.
const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

// POST /api/auth/register — Naya user account banata hai.
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Basic input validation.
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "name, email aur password required hain",
      });
    }

    // Duplicate email check (case-insensitive normalize).
    const normalizedEmail = String(email).toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Is email se account pehle se exist karta hai",
      });
    }

    // Password hash karke save karte hain (plain text kabhi DB mein nahi).
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Privilege escalation rokne ke liye Admin self-assign block karte hain.
    const allowedRoles = ["User", "Organizer"];
    const safeRole = allowedRoles.includes(role) ? role : "User";

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: safeRole,
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Register karte waqt server error aaya",
      error: err.message,
    });
  }
};

// POST /api/auth/login — Credentials verify karke JWT return karta hai.
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "email aur password required hain",
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Login karte waqt server error aaya",
      error: err.message,
    });
  }
};

module.exports = { register, login };