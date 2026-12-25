// 'jsonwebtoken' se hum aane wale Bearer token ko verify karenge.
const jwt = require("jsonwebtoken");

// User model import karte hain taaki token ke andar ki id se fresh user data le sakein.
const User = require("../models/User");

// 'protect' middleware: check karta hai ki user logged-in hai aur valid JWT token bhej raha hai ya nahi.
const protect = async (req, res, next) => {
  try {
    let token;

    // Request ke 'Authorization' header mein token aksar "Bearer <token>" format mein aata hai.
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      // "Bearer " ke baad wala actual token nikal rahe hain.
      token = req.headers.authorization.split(" ")[1];
    }

    // Agar token mila hi nahi toh '401 Unauthorized' bhej do.
    if (!token) {
      return res
        .status(401)
        .json({ message: "Access denied: Token missing hai, pehle login karo" });
    }

    // 'jwt.verify(token, secret)' token ko decode aur validate karta hai; expire ya fake ho toh error throw karega.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Database se user nikal rahe hain; '.select("-passwordHash")' se passwordHash response/req mein nahi aayega.
    const user = await User.findById(decoded.id).select("-passwordHash");

    if (!user) {
      return res.status(401).json({ message: "Invalid token: User nahi mila" });
    }

    // 'req.user' mein logged-in user attach kar dete hain taaki agle controller/middleware ko pata chale kaun request kar raha hai.
    req.user = user;

    // 'next()' call karke request ko agle middleware ya controller ke paas bhejte hain.
    next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Token invalid ya expire ho gaya hai", error: error.message });
  }
};

// 'authorize(...allowedRoles)' ek higher-order function hai jo role-based access control (RBAC) deta hai.
// Example: authorize("ORGANIZER", "ADMIN")
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    // Agar 'protect' pehle nahi chala ya user ka role allowed list mein nahi hai toh '403 Forbidden' bhejo.
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Is action ke liye ${allowedRoles.join(" ya ")} role zaroori hai`,
      });
    }

    // Role match ho gaya toh aage badho.
    next();
  };
};

// Dono middlewares export karte hain.
module.exports = { protect, authorize };