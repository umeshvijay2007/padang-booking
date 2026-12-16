const jwt = require("jsonwebtoken");

const JWT_SECRET =
  process.env.JWT_SECRET || "padangbooking_local_dev_secret_change_in_prod";

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

function requireAuth(req, res, next) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }
}

function optionalAuth(req, res, next) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (token) {
    try {
      req.auth = jwt.verify(token, JWT_SECRET);
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ error: "Forbidden for your role" });
    }
    return next();
  };
}

module.exports = { signToken, requireAuth, optionalAuth, requireRole };
