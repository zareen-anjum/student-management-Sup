const ApiError = require("../utils/ApiError");

// Handles requests to routes that don't exist
const notFound = (req, res, next) => {
  const error = new ApiError(404, `Route not found - ${req.originalUrl}`);
  next(error);
};

// Centralized error handler - converts various error types into a consistent JSON response
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors || null;

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => e.message);
    message = "Validation failed";
  }

  // PostgreSQL duplicate key error (e.g. unique email / student ID)
  if (err.code === "23505" || err.code === 11000) {
    statusCode = 400;
    message = "A record with this email or student ID already exists";
  }

  // PostgreSQL invalid UUID, date, range, or check constraint
  if (["22P02", "22007", "22003", "23502", "23514"].includes(err.code)) {
    statusCode = 400;
    message = "Invalid data provided";
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

module.exports = { notFound, errorHandler };
