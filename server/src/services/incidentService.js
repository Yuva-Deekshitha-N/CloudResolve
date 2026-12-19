const Incident = require("../models/Incident");
const ApiError = require("../utils/ApiError");

const UNRESOLVED_STATUSES = ["open", "investigating", "identified"];

const createIncident = async ({ userId, serviceId, title, description, severity, source = "manual", performedBy }) => {
  if (source === "automatic") {
    const existing = await Incident.findOne({
      serviceId,
      source: "automatic",
      status: { $in: UNRESOLVED_STATUSES },
    });
    if (existing) {
      throw new ApiError(409, "An unresolved automatic incident already exists for this service");
    }
  }

  const incident = await Incident.create({
    userId,
    serviceId,
    title,
    description,
    severity,
    source,
    status: "open",
    timeline: [
      {
        action: "Incident created",
        previousStatus: null,
        newStatus: "open",
        performedBy: performedBy || userId,
        timestamp: new Date(),
      },
    ],
  });

  return incident;
};

const updateIncident = async (incident, updates, performedBy) => {
  const { severity, status, resolutionNotes } = updates;

  if (severity !== undefined) {
    incident.severity = severity;
  }

  if (resolutionNotes !== undefined) {
    incident.resolutionNotes = resolutionNotes;
  }

  if (status !== undefined && status !== incident.status) {
    const previousStatus = incident.status;

    incident.status = status;

    if (status === "resolved") {
      incident.resolvedAt = new Date();
    } else if (previousStatus === "resolved") {
      incident.resolvedAt = null;
    }

    incident.timeline.push({
      action: "Status updated",
      previousStatus,
      newStatus: status,
      performedBy,
      timestamp: new Date(),
    });
  }

  await incident.save();
  return incident;
};

module.exports = { createIncident, updateIncident, UNRESOLVED_STATUSES };
