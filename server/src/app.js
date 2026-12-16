const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");

const ApiError = require("./utils/ApiError");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Security middleware
app.use(helmet());

// Allow requests from the frontend
app.use(
  cors({
    origin:
      process.env.CLIENT_URL || "http://localhost:5173",
  })
);

// Parse incoming JSON requests
app.use(express.json({ limit: "10kb" }));

// HTTP request logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to CloudResolve API",
  });
});

// Backend health-check endpoint
app.get("/api/health", (req, res) => {
  const isConnected =
    mongoose.connection.readyState === 1;

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    message: isConnected
      ? "CloudResolve API is running"
      : "Database is unavailable",
    database: isConnected
      ? "connected"
      : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Handle unknown routes
app.use((req, res, next) => {
  next(new ApiError(404, "Route not found"));
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;