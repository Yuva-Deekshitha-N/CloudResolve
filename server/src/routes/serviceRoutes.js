const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");
const { createServiceValidator, updateServiceValidator } = require("../validators/serviceValidator");
const { createService, listServices, getService, updateService, deleteService } = require("../controllers/serviceController");
const { triggerManualCheck, getHealthLogs } = require("../controllers/monitoringController");
const { createServiceLimiter, manualCheckLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

router.use(authenticate);

// Service CRUD
router.post("/", createServiceLimiter, createServiceValidator, validateRequest, createService);
router.get("/", listServices);
router.get("/:id", getService);
router.patch("/:id", updateServiceValidator, validateRequest, updateService);
router.delete("/:id", deleteService);

// Manual health check (prevents overlap)
router.post("/:id/check", manualCheckLimiter, triggerManualCheck);

// Health log retrieval
router.get("/:id/logs", getHealthLogs);

module.exports = router;
