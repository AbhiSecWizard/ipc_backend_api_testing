
import mongoose, { Schema, type InferSchemaType } from "mongoose";

// Role schema
const roleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    permissions: [
      {
        type: Schema.Types.ObjectId,
        ref: "Permission",
      },
    ],

    isSystem: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
roleSchema.index({ name: 1 }, { unique: true });

// Infer role type from schema
export type IRole = InferSchemaType<typeof roleSchema>;

// Reuse existing model or create a new one
export const Role: mongoose.Model<IRole> =
  (mongoose.models.Role as mongoose.Model<IRole> | undefined) ??
  mongoose.model<IRole>("Role", roleSchema);


  