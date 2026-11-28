import mongoose, { Schema, Types } from "mongoose";

export interface EmployeeDocumentRecord {
  employee: Types.ObjectId;
  documentType: string;
  documentName: string;
  fileUrl: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  issueDate?: Date;
  expiryDate?: Date;
  verificationStatus: "pending" | "verified" | "rejected";
  verificationRemarks?: string;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  uploadedBy: Types.ObjectId;
  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const employeeDocumentSchema = new Schema<EmployeeDocumentRecord>(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      index: true
    },
    documentType: {
      type: String,
      enum: [
        "identity",
        "address",
        "education",
        "experience",
        "offer_letter",
        "appointment_letter",
        "salary_slip",
        "other"
      ],
      required: true
    },
    documentName: { type: String, required: true, trim: true, maxlength: 200 },
    fileUrl: { type: String, required: true, trim: true, maxlength: 2000 },
    fileName: { type: String, trim: true, maxlength: 255 },
    mimeType: { type: String, trim: true, maxlength: 150 },
    fileSize: { type: Number, min: 0 },
    issueDate: Date,
    expiryDate: Date,
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
      index: true
    },
    verificationRemarks: { type: String, trim: true, maxlength: 1000 },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
    verifiedAt: Date,
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: Date,
    deletedBy: { type: Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

employeeDocumentSchema.index({ employee: 1, documentType: 1, isDeleted: 1 });

export const EmployeeDocument: mongoose.Model<EmployeeDocumentRecord> =
  (mongoose.models.EmployeeDocument as mongoose.Model<EmployeeDocumentRecord> | undefined) ??
  mongoose.model<EmployeeDocumentRecord>("EmployeeDocument", employeeDocumentSchema);