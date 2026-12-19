const { body } = require("express-validator");

const createIncidentValidator = [
  body("serviceId")
    .notEmpty()
    .withMessage("Service ID is required")
    .isMongoId()
    .withMessage("Invalid service ID"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 150 })
    .withMessage("Title must be at most 150 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must be at most 1000 characters"),

  body("severity")
    .notEmpty()
    .withMessage("Severity is required")
    .isIn(["critical", "high", "medium", "low"])
    .withMessage("Severity must be critical, high, medium or low"),

  body("source")
    .optional()
    .custom((value) => {
      if (value === "automatic") {
        throw new Error("Source cannot be set to automatic manually");
      }
      return true;
    }),
];

const updateIncidentValidator = [
  body("severity")
    .optional()
    .isIn(["critical", "high", "medium", "low"])
    .withMessage("Severity must be critical, high, medium or low"),

  body("status")
    .optional()
    .isIn(["open", "investigating", "identified", "resolved"])
    .withMessage("Status must be open, investigating, identified or resolved"),

  body("resolutionNotes")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Resolution notes must be at most 1000 characters"),
];

module.exports = { createIncidentValidator, updateIncidentValidator };
