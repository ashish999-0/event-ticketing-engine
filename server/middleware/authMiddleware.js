// 'jsonwebtoken' incoming JWT token ko verify karne ke liye.
const jwt = require("jsonwebtoken");
// User model se verified user ka latest data/role DB se laane ke liye.
const User = require("../models/User");

// 1. protect middleware — check karta hai ki user ke paas valid JWT token hai ya nahi.
const protect = async (req, res, next) => {
  try {
    let token;

    // Request header mein 'Authorization: Bearer <token>' format check karte hain.
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      // 'Bearer ' ke baad wala actual token string nikalte hain.
      token = req.headers.authorization.split(" ")[1];
    }

    // Agar token missing hai toh 401 Unauthorized return karte hain.
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied: Token missing hai, pehle login karo",
      });
    }

    // Secret key se token verify aur decode karte hain (payload mein { id, role } hota hai).
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // DB se user fetch karte hain (password exclude karke) taaki fresh role/status mile.
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Token invalid hai: User ab exist nahi karta",
      });
    }

    // req.user mein user data attach kar dete hain taaki aage controllers ise use kar sakein.
    req.user = user;

    // Agle middleware ya controller function par request bhej dete hain.
    next();
  } catch (err) {
    // Expired ya tampered token aane par 401 return karte hain.
    return res.status(401).json({
      success: false,
      message: "Invalid ya expired token",
      error: err.message,
    });
  }
};

// 2. authorize middleware (RBAC) — check karta hai ki user ka role allowed roles mein hai ya nahi.
// Usage example: router.post("/", protect, authorize("Organizer", "Admin"), createEvent);
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    // Safety check: agar protect pehle nahi chala toh req.user nahi hoga.
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required hai",
      });
    }

    // Agar user ka role allowedRoles list mein nahi hai toh 403 Forbidden.
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access forbidden: '${req.user.role}' role ko ye action allowed nahi hai`,
      });
    }

    // Role match ho gaya — next handler par jao.
    next();
  };
};

module.exports = { protect, authorize };