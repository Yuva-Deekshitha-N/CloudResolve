const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");
const { createIncidentValidator, updateIncidentValidator } = require("../validators/incidentValidator");
const { create, list, getOne, update, remove } = require("../controllers/incidentController");
const { createIncidentLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

router.use(authenticate);

router.post("/", createIncidentLimiter, createIncidentValidator, validateRequest, create);
router.get("/", list);
router.get("/:id", getOne);
router.patch("/:id", updateIncidentValidator, validateRequest, update);
router.delete("/:id", remove);

module.exports = router;
