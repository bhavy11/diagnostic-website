const jwt = require('jsonwebtoken');

// Gatekeeper 1: is the person logged in?
function requireAuth(req, res, next) {
  const token = req.cookies.token; // set by cookie-parser from the browser's cookie
  if (!token) {
    return res.status(401).json({ message: 'not logged in' });
  }
  try {
    // verify() checks the signature and expiry. It throws if either is bad.
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role, iat, exp }
    next(); // allowed: continue to the real route
  } catch (err) {
    return res.status(401).json({ message: 'invalid or expired session' });
  }
}

// Gatekeeper 2: does the person have the right role? Use AFTER requireAuth.
// Example: requireRole('admin')  or  requireRole('admin', 'collector')
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'you are not allowed to do this' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
