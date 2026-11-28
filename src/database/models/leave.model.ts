import mongoose, { Schema, Types } from "mongoose";

export interface LeaveDocument {
  employee: Types.ObjectId;
  leaveType: "casual" | "sick" | "earned" | "unpaid" | "other";
  startDate: Date;
  endDate: Date;
  totalDays: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  reviewRemarks?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const leaveSchema = new Schema<LeaveDocument>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    leaveType: {
      type: String,
      enum: ["casual", "sick", "earned", "unpaid", "other"],
      required: true
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalDays: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true, maxlength: 1500 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
      index: true
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    reviewRemarks: { type: String, trim: true, maxlength: 1000 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

leaveSchema.index({ employee: 1, startDate: 1, endDate: 1 });

export const Leave: mongoose.Model<LeaveDocument> =
  (mongoose.models.Leave as mongoose.Model<LeaveDocument> | undefined) ??
  mongoose.model<LeaveDocument>("Leave", leaveSchema);