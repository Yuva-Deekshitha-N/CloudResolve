const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const { getSummary, getTrends } = require("../controllers/dashboardController");

const router = express.Router();

router.use(authenticate);

router.get("/summary", getSummary);
router.get("/trends", getTrends);

module.exports = router;
