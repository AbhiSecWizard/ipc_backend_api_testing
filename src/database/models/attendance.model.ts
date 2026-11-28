import mongoose, { Schema, Types } from "mongoose";

export interface AttendanceDocument {
  employee: Types.ObjectId;
  attendanceDate: Date;
  checkIn?: Date;
  checkOut?: Date;
  status: "present" | "absent" | "half_day" | "leave" | "holiday";
  source: "manual" | "self";
  notes?: string;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<AttendanceDocument>(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      index: true
    },
    attendanceDate: {
      type: Date,
      required: true
    },
    checkIn: Date,
    checkOut: Date,
    status: {
      type: String,
      enum: ["present", "absent", "half_day", "leave", "holiday"],
      default: "present",
      required: true
    },
    source: {
      type: String,
      enum: ["manual", "self"],
      default: "manual"
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000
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

attendanceSchema.index(
  { employee: 1, attendanceDate: 1 },
  { unique: true }
);

attendanceSchema.index({ attendanceDate: -1, status: 1 });

export const Attendance: mongoose.Model<AttendanceDocument> =
  (mongoose.models.Attendance as mongoose.Model<AttendanceDocument> | undefined) ??
  mongoose.model<AttendanceDocument>("Attendance", attendanceSchema);