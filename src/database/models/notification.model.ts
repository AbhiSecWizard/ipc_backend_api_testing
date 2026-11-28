import mongoose, { Schema, type InferSchemaType } from "mongoose";

const notificationSchema = new Schema(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    type: {
      type: String,
      enum: [
        "booking",
        "payment",
        "invoice",
        "complaint",
        "inventory",
        "leave",
        "payroll",
        "system",
        "general"
      ],
      default: "general",
      index: true
    },
    priority: {
      type: String,
      enum: ["low", "normal", "high"],
      default: "normal"
    },
    entityType: String,
    entityId: Schema.Types.ObjectId,
    actionUrl: {
      type: String,
      trim: true,
      maxlength: 500
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    },
    readAt: Date,
    expiresAt: Date
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { expiresAt: { $type: "date" } } }
);

export type NotificationDocument = InferSchemaType<typeof notificationSchema>;

export const Notification: mongoose.Model<NotificationDocument> =
  (mongoose.models.Notification as mongoose.Model<NotificationDocument> | undefined) ??
  mongoose.model<NotificationDocument>("Notification", notificationSchema);