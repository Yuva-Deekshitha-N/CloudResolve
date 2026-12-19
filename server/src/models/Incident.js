const mongoose = require("mongoose");

const timelineEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, default: null },
    performedBy: { type: mongoose.Schema.Types.Mixed, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [150, "Title must be at most 150 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description must be at most 1000 characters"],
      default: "",
    },
    severity: {
      type: String,
      enum: ["critical", "high", "medium", "low"],
      required: [true, "Severity is required"],
    },
    status: {
      type: String,
      enum: ["open", "investigating", "identified", "resolved"],
      default: "open",
    },
    source: {
      type: String,
      enum: ["manual", "automatic"],
      default: "manual",
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [1000, "Resolution notes must be at most 1000 characters"],
      default: "",
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

incidentSchema.index({ userId: 1, status: 1 });
incidentSchema.index({ serviceId: 1, status: 1 });

// Prevent duplicate unresolved automatic incidents per service
incidentSchema.index(
  { serviceId: 1, source: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: {
      source: "automatic",
      status: { $in: ["open", "investigating", "identified"] },
    },
    name: "unique_unresolved_automatic_incident",
  }
);

module.exports = mongoose.model("Incident", incidentSchema);
