import { Types } from "mongoose";
import { Payroll } from "../../database/models/payroll.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { AppError } from "../../shared/errors/app-error.js";

const recalculate = (payroll: any) => {
  const gross = payroll.basicSalary + payroll.allowances + payroll.bonus;
  const net = gross - payroll.deductions;

  if (net < 0) throw new AppError("Deductions cannot exceed gross salary", 400);

  payroll.grossSalary = gross;
  payroll.netSalary = net;
};

export class PayrollService {
  static async create(data: any, userId: string) {
    const employee = await Employee.findOne({
      _id: data.employeeId,
      isDeleted: false,
      status: "Active"
    });

    if (!employee) throw new AppError("Active employee not found", 404);

    const existing = await Payroll.findOne({
      employee: employee._id,
      month: data.month,
      year: data.year
    });

    if (existing) throw new AppError("Payroll already exists for this employee and month", 409);

    const payroll = new Payroll({
      employee: employee._id,
      month: data.month,
      year: data.year,
      basicSalary: data.basicSalary,
      allowances: data.allowances,
      bonus: data.bonus,
      deductions: data.deductions,
      workingDays: data.workingDays,
      presentDays: data.presentDays,
      leaveDays: data.leaveDays,
      notes: data.notes,
      createdBy: new Types.ObjectId(userId)
    });

    recalculate(payroll);
    await payroll.save();

    return payroll;
  }

  static async list(query: any) {
    const filter: Record<string, any> = {};

    if (query.employeeId) filter.employee = query.employeeId;
    if (query.month) filter.month = query.month;
    if (query.year) filter.year = query.year;
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      Payroll.find(filter)
        .populate("employee", "employeeCode name department designation")
        .sort({ year: -1, month: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Payroll.countDocuments(filter)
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
    const payroll = await Payroll.findById(id)
      .populate("employee", "employeeCode name department designation");

    if (!payroll) throw new AppError("Payroll record not found", 404);
    return payroll;
  }

  static async update(id: string, data: any) {
    const payroll = await Payroll.findById(id);

    if (!payroll) throw new AppError("Payroll record not found", 404);
    if (payroll.status !== "draft") {
      throw new AppError("Only draft payroll records can be updated", 400);
    }

    Object.assign(payroll, data);

    if (payroll.presentDays > payroll.workingDays) {
      throw new AppError("Present days cannot exceed working days", 400);
    }

    recalculate(payroll);
    await payroll.save();

    return payroll;
  }

  static async approve(id: string, userId: string) {
    const payroll = await Payroll.findById(id);

    if (!payroll) throw new AppError("Payroll record not found", 404);
    if (payroll.status !== "draft") {
      throw new AppError("Only draft payroll can be approved", 400);
    }

    payroll.status = "approved";
    payroll.approvedBy = new Types.ObjectId(userId);
    await payroll.save();

    return payroll;
  }

  static async markPaid(id: string, data: any, userId: string) {
    const payroll = await Payroll.findById(id);

    if (!payroll) throw new AppError("Payroll record not found", 404);
    if (payroll.status !== "approved") {
      throw new AppError("Only approved payroll can be marked as paid", 400);
    }

    payroll.status = "paid";
    payroll.paymentDate = data.paymentDate ?? new Date();
    payroll.paymentMethod = data.paymentMethod;
    payroll.paymentReference = data.paymentReference;
    payroll.paidBy = new Types.ObjectId(userId);

    await payroll.save();
    return payroll;
  }

  static async cancel(id: string) {
    const payroll = await Payroll.findById(id);

    if (!payroll) throw new AppError("Payroll record not found", 404);
    if (payroll.status === "paid") {
      throw new AppError("Paid payroll cannot be cancelled", 400);
    }
    if (payroll.status === "cancelled") {
      throw new AppError("Payroll is already cancelled", 400);
    }

    payroll.status = "cancelled";
    await payroll.save();

    return payroll;
  }

  static async summary(month?: number, year?: number) {
    const match: Record<string, any> = {};
    if (month) match.month = month;
    if (year) match.year = year;

    const [summary] = await Payroll.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalGross: { $sum: "$grossSalary" },
          totalNet: { $sum: "$netSalary" },
          paidAmount: {
            $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$netSalary", 0] }
          },
          pendingAmount: {
            $sum: { $cond: [{ $in: ["$status", ["draft", "approved"]] }, "$netSalary", 0] }
          }
        }
      }
    ]);

    return summary ?? {
      totalRecords: 0,
      totalGross: 0,
      totalNet: 0,
      paidAmount: 0,
      pendingAmount: 0
    };
  }
}