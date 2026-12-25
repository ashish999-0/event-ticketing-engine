// 'bcryptjs' password ko encrypt (hash) aur verify karne ke liye use hota hai.
const bcrypt = require("bcryptjs");

// Apna User model aur token helper import karte hain.
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are Mandatory Fields!" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "User already Exists!" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Apne User schema enum ke mutabik casing rakho (e.g., "Organizer" / "User" ya "ORGANIZER" / "USER").
    const allowedRole = role === "Organizer" ? "Organizer" : "User";

    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: allowedRole,
    });

    const token = await generateToken(user._id, user.role);

    return res.status(201).json({
      message: "User registered Successfully!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Error in Registration", error: err.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "email and password are mandatory fields!" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: "Invalid Email or Password!" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid Email or Password!" });
    }

    const token = await generateToken(user._id, user.role);

    return res.status(200).json({
      message: "User login Successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email, // 'user,email' typo fix kiya gaya hai
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Error in Login!", error: err.message });
  }
};

module.exports = { registerUser, loginUser };