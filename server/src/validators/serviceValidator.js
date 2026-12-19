const { body } = require("express-validator");
const validateServiceUrl = require("../utils/validateServiceUrl");

const serviceUrlValidator = body("url")
  .trim()
  .notEmpty()
  .withMessage("URL is required")
  .custom(async (value) => {
    await validateServiceUrl(value);
    return true;
  });

const serviceUrlOptionalValidator = body("url")
  .optional()
  .trim()
  .custom(async (value) => {
    await validateServiceUrl(value);
    return true;
  });

const commonFields = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Service name is required")
    .isLength({ max: 100 })
    .withMessage("Name must be at most 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Description must be at most 300 characters"),

  body("checkIntervalMinutes")
    .optional()
    .isInt({ min: 1, max: 60 })
    .withMessage("Interval must be an integer between 1 and 60"),
];

const createServiceValidator = [
  ...commonFields,
  serviceUrlValidator,
];

const updateServiceValidator = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Service name cannot be empty")
    .isLength({ max: 100 })
    .withMessage("Name must be at most 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Description must be at most 300 characters"),

  body("checkIntervalMinutes")
    .optional()
    .isInt({ min: 1, max: 60 })
    .withMessage("Interval must be an integer between 1 and 60"),

  body("isActive")
    .optional()
    .isBoolean()
    .withMessage("isActive must be a boolean"),

  serviceUrlOptionalValidator,
];

module.exports = { createServiceValidator, updateServiceValidator };
