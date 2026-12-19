const mongoose = require("mongoose");
const Service = require("../models/Service");
const Incident = require("../models/Incident");
const { createIncident, updateIncident } = require("../services/incidentService");
const ApiError = require("../utils/ApiError");

const create = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { serviceId, title, description, severity } = req.body;

    if (!mongoose.isValidObjectId(serviceId)) {
      return next(new ApiError(400, "Invalid service ID"));
    }

    const service = await Service.findById(serviceId);
    if (!service || service.userId.toString() !== userId.toString()) {
      return next(new ApiError(404, "Service not found"));
    }

    const incident = await createIncident({
      userId,
      serviceId,
      title,
      description,
      severity,
      source: "manual",
      performedBy: userId,
    });

    res.status(201).json({
      success: true,
      message: "Incident created successfully",
      data: { incident },
    });
  } catch (err) {
    next(err);
  }
};

const list = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status, severity, source, serviceId, search, page = 1, limit = 20 } = req.query;

    const filter = { userId };

    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (source) filter.source = source;
    if (serviceId && mongoose.isValidObjectId(serviceId)) filter.serviceId = serviceId;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [incidents, total] = await Promise.all([
      Incident.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Incident.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Incidents retrieved successfully",
      data: {
        incidents,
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

const getOne = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid incident ID"));
    }

    const incident = await Incident.findOne({ _id: id, userId: req.user._id });

    if (!incident) {
      return next(new ApiError(404, "Incident not found"));
    }

    res.status(200).json({
      success: true,
      message: "Incident retrieved successfully",
      data: { incident },
    });
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid incident ID"));
    }

    const incident = await Incident.findOne({ _id: id, userId: req.user._id });

    if (!incident) {
      return next(new ApiError(404, "Incident not found"));
    }

    const updated = await updateIncident(incident, req.body, req.user._id);

    res.status(200).json({
      success: true,
      message: "Incident updated successfully",
      data: { incident: updated },
    });
  } catch (err) {
    next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new ApiError(400, "Invalid incident ID"));
    }

    const incident = await Incident.findOne({ _id: id, userId: req.user._id });

    if (!incident) {
      return next(new ApiError(404, "Incident not found"));
    }

    await incident.deleteOne();

    res.status(200).json({
      success: true,
      message: "Incident deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { create, list, getOne, update, remove };
