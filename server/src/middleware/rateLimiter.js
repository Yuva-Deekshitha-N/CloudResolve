const { rateLimit } = require("express-rate-limit");

const isTest = process.env.NODE_ENV === "test";

const make = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max: isTest ? 0 : max,
    skip: () => isTest,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
  });

const registerLimiter = make(60 * 1000, 5, "Too many registration attempts, please try again later");
const loginLimiter    = make(60 * 1000, 10, "Too many login attempts, please try again later");
const createServiceLimiter  = make(60 * 1000, 20, "Too many service creation requests, please try again later");
const createIncidentLimiter = make(60 * 1000, 30, "Too many incident creation requests, please try again later");
const manualCheckLimiter    = make(60 * 1000, 10, "Too many manual check requests, please try again later");

module.exports = { registerLimiter, loginLimiter, createServiceLimiter, createIncidentLimiter, manualCheckLimiter };