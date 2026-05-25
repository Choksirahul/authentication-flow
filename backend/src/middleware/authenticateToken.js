const jwt = require("jsonwebtoken");

const jwtSecret = process.env.JWT_SECRET || "dev-jwt-secret-change-me";

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const [scheme, token] = authHeader ? authHeader.split(" ") : [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      message: "Authentication token is required",
    });
  }

  try {
    req.user = jwt.verify(token, jwtSecret);
    return next();
  } catch (_error) {
    return res.status(403).json({
      message: "Invalid or expired authentication token",
    });
  }
}

module.exports = {
  authenticateToken,
};
