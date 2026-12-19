const mongoose = require("mongoose");
const Service = require("../models/Service");
const Incident = require("../models/Incident");
const HealthLog = require("../models/HealthLog");
const ApiError = require("../utils/ApiError");

const MAX_SERVICES_PER_USER = 20;

const createService = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const count = await Service.countDocuments({ userId });
    if (count >= MAX_SERVICES_PER_USER) {
      return next(new ApiError(400, `Maximum of ${MAX_SERVICES_PER_USER} services allowed per user`));
    }

    const { name, url, description, checkIntervalMinutes } = req.body;

    const service = await Service.create({
      userId,
      name,
      url,
      description,
      checkIntervalMinutes,
      nextCheckAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: { service },
    });
  } catch (err) {
    next(err);
  }
};

const listServices = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { search, status, page = 1, limit = 20 } = req.query;

    const filter = { userId };

    if (status) {
      filter.status = status;
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { url: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [services, total] = await Promise.all([
      Service.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Service.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Services retrieved successfully",
      data: {
        services,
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

const getService = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid service ID"));
    }

    const service = await Service.findById(id);

    if (!service) {
      return next(new ApiError(404, "Service not found"));
    }

    if (service.userId.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, "Access forbidden"));
    }

    res.status(200).json({
      success: true,
      message: "Service retrieved successfully",
      data: { service },
    });
  } catch (err) {
    next(err);
  }
};

const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid service ID"));
    }

    const service = await Service.findById(id);

    if (!service) {
      return next(new ApiError(404, "Service not found"));
    }

    if (service.userId.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, "Access forbidden"));
    }

    const allowed = ["name", "url", "description", "checkIntervalMinutes", "isActive"];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        service[field] = req.body[field];
      }
    });

    await service.save();

    res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: { service },
    });
  } catch (err) {
    next(err);
  }
};

const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid service ID"));
    }

    const service = await Service.findById(id);

    if (!service) {
      return next(new ApiError(404, "Service not found"));
    }

    if (service.userId.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, "Access forbidden"));
    }

    // Delete the service itself
    await service.deleteOne();

    // Delete all associated health logs for this service
    await HealthLog.deleteMany({ serviceId: id });

    await Incident.deleteMany({ serviceId: id, source: "automatic", status: { $in: ["open", "investigating", "identified"] } });

    res.status(200).json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createService, listServices, getService, updateService, deleteService };
