const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");

const authenticate = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return next(new ApiError(401, "Authentication required"));
    }

    const token = authorization.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
        issuer: "cloudresolve",
        audience: "cloudresolve-api",
      }
    );

    if (!mongoose.isValidObjectId(decoded.userId)) {
      return next(new ApiError(401, "Invalid access token"));
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      return next(new ApiError(401, "User not found"));
    }

    req.user = user;

    next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(new ApiError(401, "Access token expired"));
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return next(new ApiError(401, "Invalid access token"));
    }

    next(error);
  }
};

module.exports = authenticate;