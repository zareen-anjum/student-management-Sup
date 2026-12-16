const jwt = require("jsonwebtoken");
const supabase = require("../config/supabase");
const ApiError = require("../utils/ApiError");
const { toUser } = require("../utils/recordMappers");

// Protects routes by verifying the JWT sent in the Authorization header
const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      throw new ApiError(401, "Not authorized, no token provided");
    }

    // Verify token signature and expiry
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the authenticated user to the request (excluding password)
    const { data: row, error } = await supabase
      .from("users")
      .select("id, name, email, role, avatar, created_at, updated_at")
      .eq("id", decoded.id)
      .maybeSingle();

    if (error) throw error;
    if (!row) {
      throw new ApiError(401, "Not authorized, user no longer exists");
    }

    req.user = toUser(row);
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return next(new ApiError(401, "Not authorized, invalid token"));
    }
    if (error.name === "TokenExpiredError") {
      return next(new ApiError(401, "Not authorized, token expired"));
    }
    next(error);
  }
};

module.exports = { protect };
