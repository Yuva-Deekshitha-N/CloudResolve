const mongoose = require("mongoose");
const Service = require("../models/Service");
const HealthLog = require("../models/HealthLog");
const ApiError = require("../utils/ApiError");
const monitoringService = require("../services/monitoringService");

/**
 * POST /api/services/:id/check
 * Trigger a manual health check on a service.
 * Prevents overlapping scheduled and manual checks.
 */
const triggerManualCheck = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Validate service ID
    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid service ID"));
    }

    const service = await Service.findById(id);

    if (!service) {
      return next(new ApiError(404, "Service not found"));
    }

    // Enforce resource ownership
    if (service.userId.toString() !== userId.toString()) {
      return next(new ApiError(403, "Access forbidden"));
    }

    // Check if a probe is already running for this service
    if (monitoringService.isProbeInProgress(id)) {
      return res.status(409).json({
        success: false,
        message: "A monitoring check is already in progress for this service",
      });
    }

    const result = await monitoringService.performHealthCheck(service);

    if (result.skipped) {
      return res.status(409).json({
        success: false,
        message: result.reason || "Check already in progress",
      });
    }

    res.status(200).json({
      success: true,
      message: "Manual health check completed",
      data: {
        status: result.status,
        responseTime: result.responseTime,
        errorMessage: result.errorMessage,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/services/:id/logs
 * Retrieve health-check history for a service.
 */
const getHealthLogs = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { page = 1, limit = 20 } = req.query;

    // Validate service ID
    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid service ID"));
    }

    const service = await Service.findById(id);

    if (!service) {
      return next(new ApiError(404, "Service not found"));
    }

    // Enforce resource ownership
    if (service.userId.toString() !== userId.toString()) {
      return next(new ApiError(403, "Access forbidden"));
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      HealthLog.find({ serviceId: id })
        .sort({ checkedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      HealthLog.countDocuments({ serviceId: id }),
    ]);

    res.status(200).json({
      success: true,
      message: "Health logs retrieved successfully",
      data: {
        logs,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { triggerManualCheck, getHealthLogs };