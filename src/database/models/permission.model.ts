import mongoose, { Schema, type InferSchemaType } from "mongoose";

const permissionSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      lowercase: true
    },
    module: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    action: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

permissionSchema.index({ module: 1, action: 1 }, { unique: true });

export type PermissionDocument = InferSchemaType<typeof permissionSchema>;

export const Permission: mongoose.Model<PermissionDocument> =
  (mongoose.models.Permission as mongoose.Model<PermissionDocument> | undefined) ??
  mongoose.model<PermissionDocument>("Permission", permissionSchema);