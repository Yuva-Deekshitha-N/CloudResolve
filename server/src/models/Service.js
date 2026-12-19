const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    name: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
      maxlength: [100, "Name must be at most 100 characters"],
    },
    url: {
      type: String,
      required: [true, "Service URL is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, "Description must be at most 300 characters"],
      default: "",
    },
    status: {
      type: String,
      enum: ["unknown", "operational", "degraded", "down"],
      default: "unknown",
    },
    checkIntervalMinutes: {
      type: Number,
      default: 5,
      min: [1, "Interval must be at least 1 minute"],
      max: [60, "Interval must be at most 60 minutes"],
    },
    responseTime: {
      type: Number,
      default: null,
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
    },
    consecutiveSuccesses: {
      type: Number,
      default: 0,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    nextCheckAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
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

serviceSchema.index({ userId: 1, isActive: 1 });
serviceSchema.index({ isActive: 1, nextCheckAt: 1 });

module.exports = mongoose.model("Service", serviceSchema);
