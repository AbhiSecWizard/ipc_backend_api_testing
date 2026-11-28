import mongoose, { Schema, type InferSchemaType } from "mongoose";

const systemSettingSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    company: {
      name: { type: String, trim: true, default: "" },
      legalName: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, lowercase: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
      gstin: { type: String, trim: true, uppercase: true, default: "" },
      pan: { type: String, trim: true, uppercase: true, default: "" },
      address: {
        addressLine1: { type: String, trim: true, default: "" },
        addressLine2: { type: String, trim: true, default: "" },
        city: { type: String, trim: true, default: "" },
        state: { type: String, trim: true, default: "" },
        postalCode: { type: String, trim: true, default: "" },
        country: { type: String, trim: true, default: "India" }
      },
      logoUrl: { type: String, trim: true, default: "" }
    },
    general: {
      timezone: { type: String, default: "Asia/Kolkata" },
      currency: { type: String, default: "INR" },
      dateFormat: { type: String, default: "DD-MM-YYYY" },
      financialYearStartMonth: { type: Number, default: 4, min: 1, max: 12 }
    },
    invoice: {
      prefix: { type: String, default: "INV-" },
      nextNumber: { type: Number, default: 1, min: 1 },
      defaultDueDays: { type: Number, default: 7, min: 0, max: 365 },
      defaultTerms: { type: String, default: "" },
      defaultNotes: { type: String, default: "" }
    },
    attendance: {
      workStartTime: { type: String, default: "09:00" },
      workEndTime: { type: String, default: "18:00" },
      lateAfter: { type: String, default: "09:15" },
      halfDayHours: { type: Number, default: 4, min: 0 },
      fullDayHours: { type: Number, default: 8, min: 0 }
    },
    notifications: {
      emailEnabled: { type: Boolean, default: true },
      inAppEnabled: { type: Boolean, default: true },
      bookingNotifications: { type: Boolean, default: true },
      paymentNotifications: { type: Boolean, default: true },
      complaintNotifications: { type: Boolean, default: true },
      hrNotifications: { type: Boolean, default: true }
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

export type SystemSettingDocument =
  InferSchemaType<typeof systemSettingSchema>;

export const SystemSetting: mongoose.Model<SystemSettingDocument> =
  (mongoose.models.SystemSetting as mongoose.Model<SystemSettingDocument> | undefined) ??
  mongoose.model<SystemSettingDocument>("SystemSetting", systemSettingSchema);