import mongoose, { Schema } from "mongoose";

const activityLogSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true
    },
    action: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    module: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    entityType: {
      type: String,
      trim: true
    },
    entityId: {
      type: Schema.Types.ObjectId
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 100
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 500
    }
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ module: 1, action: 1, createdAt: -1 });

export const ActivityLog =
  mongoose.models.ActivityLog ||
  mongoose.model("ActivityLog", activityLogSchema);