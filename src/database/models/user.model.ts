import {
  Schema,
  model,
  type HydratedDocument,
  type Model
} from "mongoose";

export type UserRole =
  | "super_admin"
  | "admin"
  | "manager"
  | "employee"
  | "technician";

export type UserStatus =
  | "active"
  | "inactive"
  | "suspended";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;

  role: UserRole;
  status: UserStatus;

  phone?: string;
  avatar?: string;

  refreshTokenHash?: string | null;

  lastLoginAt?: Date | null;
  passwordChangedAt?: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: [
        "super_admin",
        "admin",
        "manager",
        "employee",
        "technician"
      ],
      default: "employee",
      required: true
    },

    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
      required: true
    },

    phone: {
      type: String,
      trim: true
    },

    avatar: {
      type: String,
      trim: true
    },

    refreshTokenHash: {
      type: String,
      select: false,
      default: null
    },

    lastLoginAt: {
      type: Date,
      default: null
    },

    passwordChangedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

userSchema.index({ status: 1, role: 1 });

export const User: Model<IUser> = model<IUser>(
  "User",
  userSchema
);
