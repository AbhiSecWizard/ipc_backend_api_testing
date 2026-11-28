import mongoose, { Schema, Types } from "mongoose";

const roleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500
    },
    permissions: [{
      type: Schema.Types.ObjectId,
      ref: "Permission"
    }],
    isSystem: {
      type: Boolean,
      default: false
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

roleSchema.index({ name: 1 }, { unique: true });

export const Role =
  mongoose.models.Role ||
  mongoose.model("Role", roleSchema);