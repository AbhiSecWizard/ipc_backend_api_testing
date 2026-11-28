import { Types } from "mongoose";
import { EmployeeDocument } from "../../database/models/employee-document.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { AppError } from "../../shared/errors/app-error.js";

export class DocumentService {
  static async create(data: any, userId: string) {
    const employee = await Employee.findOne({
      _id: data.employeeId,
      isDeleted: false
    });

    if (!employee) throw new AppError("Employee not found", 404);

    return EmployeeDocument.create({
      employee: employee._id,
      documentType: data.documentType,
      documentName: data.documentName,
      fileUrl: data.fileUrl,
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSize: data.fileSize,
      issueDate: data.issueDate,
      expiryDate: data.expiryDate,
      uploadedBy: new Types.ObjectId(userId)
    });
  }

  static async list(query: any) {
    const filter: Record<string, any> = { isDeleted: false };

    if (query.employeeId) filter.employee = query.employeeId;
    if (query.documentType) filter.documentType = query.documentType;
    if (query.verificationStatus) {
      filter.verificationStatus = query.verificationStatus;
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      EmployeeDocument.find(filter)
        .populate("employee", "employeeCode name department designation")
        .populate("uploadedBy", "name email")
        .populate("verifiedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      EmployeeDocument.countDocuments(filter)
    ]);

    return {
      items,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        pages: Math.ceil(total / query.limit)
      }
    };
  }

  static async getById(id: string) {
    const document = await EmployeeDocument.findOne({
      _id: id,
      isDeleted: false
    })
      .populate("employee", "employeeCode name department designation")
      .populate("uploadedBy", "name email")
      .populate("verifiedBy", "name email");

    if (!document) throw new AppError("Employee document not found", 404);
    return document;
  }

  static async verify(id: string, decision: "verified" | "rejected", remarks: string | undefined, userId: string) {
    const document = await EmployeeDocument.findOne({
      _id: id,
      isDeleted: false
    });

    if (!document) throw new AppError("Employee document not found", 404);
    if (document.verificationStatus !== "pending") {
      throw new AppError("Only pending documents can be reviewed", 400);
    }

    document.verificationStatus = decision;
    document.verificationRemarks = remarks;
    document.verifiedBy = new Types.ObjectId(userId);
    document.verifiedAt = new Date();

    await document.save();
    return document;
  }

  static async delete(id: string, userId: string) {
    const document = await EmployeeDocument.findOne({
      _id: id,
      isDeleted: false
    });

    if (!document) throw new AppError("Employee document not found", 404);

    document.isDeleted = true;
    document.deletedAt = new Date();
    document.deletedBy = new Types.ObjectId(userId);

    await document.save();

    return { message: "Employee document archived successfully" };
  }

  static async employeeDocuments(employeeId: string) {
    const employee = await Employee.findOne({
      _id: employeeId,
      isDeleted: false
    });

    if (!employee) throw new AppError("Employee not found", 404);

    return EmployeeDocument.find({
      employee: employee._id,
      isDeleted: false
    }).sort({ createdAt: -1 });
  }
}