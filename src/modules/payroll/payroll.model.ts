import mongoose, { Schema, Types } from "mongoose";

export interface PayrollDocument {
  employee: Types.ObjectId;
  month: number;
  year: number;
  basicSalary: number;
  allowances: number;
  bonus: number;
  deductions: number;
  workingDays: number;
  presentDays: number;
  leaveDays: number;
  grossSalary: number;
  netSalary: number;
  status: "draft" | "approved" | "paid" | "cancelled";
  paymentDate?: Date;
  paymentMethod?: "bank_transfer" | "upi" | "cash" | "cheque" | "other";
  paymentReference?: string;
  notes?: string;
  createdBy: Types.ObjectId;
  approvedBy?: Types.ObjectId;
  paidBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const payrollSchema = new Schema<PayrollDocument>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    basicSalary: { type: Number, required: true, min: 0 },
    allowances: { type: Number, default: 0, min: 0 },
    bonus: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    workingDays: { type: Number, required: true, min: 0 },
    presentDays: { type: Number, required: true, min: 0 },
    leaveDays: { type: Number, default: 0, min: 0 },
    grossSalary: { type: Number, required: true, min: 0 },
    netSalary: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["draft", "approved", "paid", "cancelled"],
      default: "draft",
      index: true
    },
    paymentDate: Date,
    paymentMethod: {
      type: String,
      enum: ["bank_transfer", "upi", "cash", "cheque", "other"]
    },
    paymentReference: { type: String, trim: true, maxlength: 150 },
    notes: { type: String, trim: true, maxlength: 1500 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    paidBy: { type: Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });
payrollSchema.index({ year: -1, month: -1, status: 1 });

export const Payroll: mongoose.Model<PayrollDocument> =
  (mongoose.models.Payroll as mongoose.Model<PayrollDocument> | undefined) ??
  mongoose.model<PayrollDocument>("Payroll", payrollSchema);