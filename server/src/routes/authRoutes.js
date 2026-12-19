const express = require("express");
const { registerValidator, loginValidator } = require("../validators/authValidator");
const { registerLimiter, loginLimiter } = require("../middleware/rateLimiter");
const { register, login } = require("../controllers/authController");
const authenticate = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  "/register",
  registerLimiter,
  registerValidator,
  validateRequest,
  register
);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and return JWT
 * @access  Public
 */
router.post(
  "/login",
  loginLimiter,
  loginValidator,
  validateRequest,
  login
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile (protected)
 * @access  Private
 */
router.get(
  "/me",
  authenticate,
  (req, res) => {
    // This route is already protected by authenticate middleware
    // The controller function is kept separate for consistency
    return res.status(200).json({
      success: true,
      message: "User profile retrieved",
      data: {
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          createdAt: req.user.createdAt,
          updatedAt: req.user.updatedAt,
        },
      },
    });
  }
);

module.exports = router;