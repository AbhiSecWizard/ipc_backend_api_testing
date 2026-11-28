import { Types } from "mongoose";
import { Leave } from "../../database/models/leave.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { AppError } from "../../shared/errors/app-error.js";

const dayStart = (date: Date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const dayEnd = (date: Date) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

const calculateDays = (start: Date, end: Date) => {
  const startDate = dayStart(start).getTime();
  const endDate = dayStart(end).getTime();
  return Math.floor((endDate - startDate) / 86400000) + 1;
};

export class LeaveService {
  static async create(data: any, userId: string) {
    const employee = await Employee.findOne({
      _id: data.employeeId,
      isDeleted: false,
      status: "Active"
    });

    if (!employee) throw new AppError("Active employee not found", 404);

    const startDate = dayStart(data.startDate);
    const endDate = dayEnd(data.endDate);

    const overlapping = await Leave.findOne({
      employee: employee._id,
      status: { $in: ["pending", "approved"] },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    });

    if (overlapping) {
      throw new AppError("An existing leave request overlaps these dates", 409);
    }

    return Leave.create({
      employee: employee._id,
      leaveType: data.leaveType,
      startDate,
      endDate,
      totalDays: calculateDays(startDate, endDate),
      reason: data.reason,
      createdBy: new Types.ObjectId(userId)
    });
  }

  static async list(query: any) {
    const filter: Record<string, any> = {};

    if (query.employeeId) filter.employee = query.employeeId;
    if (query.status) filter.status = query.status;
    if (query.leaveType) filter.leaveType = query.leaveType;

    if (query.from || query.to) {
      filter.startDate = {};
      if (query.from) filter.startDate.$gte = dayStart(query.from);
      if (query.to) filter.startDate.$lte = dayEnd(query.to);
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      Leave.find(filter)
        .populate("employee", "employeeCode name department designation")
        .populate("reviewedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Leave.countDocuments(filter)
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
    const leave = await Leave.findById(id)
      .populate("employee", "employeeCode name department designation")
      .populate("reviewedBy", "name email");

    if (!leave) throw new AppError("Leave request not found", 404);
    return leave;
  }

  static async review(id: string, decision: "approved" | "rejected", remarks: string | undefined, userId: string) {
    const leave = await Leave.findById(id);

    if (!leave) throw new AppError("Leave request not found", 404);
    if (leave.status !== "pending") {
      throw new AppError("Only pending leave requests can be reviewed", 400);
    }

    leave.status = decision;
    leave.reviewedBy = new Types.ObjectId(userId);
    leave.reviewedAt = new Date();
    leave.reviewRemarks = remarks;

    await leave.save();
    return leave;
  }

  static async cancel(id: string, userId: string) {
    const leave = await Leave.findById(id);

    if (!leave) throw new AppError("Leave request not found", 404);
    if (leave.status !== "pending" && leave.status !== "approved") {
      throw new AppError("This leave request cannot be cancelled", 400);
    }

    if (leave.employee.toString() !== userId) {
      throw new AppError("You can only cancel your own leave request", 403);
    }

    leave.status = "cancelled";
    await leave.save();
    return leave;
  }

  static async summary(employeeId?: string) {
    const match: Record<string, any> = {};
    if (employeeId) match.employee = new Types.ObjectId(employeeId);

    const rows = await Leave.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$status",
          requests: { $sum: 1 },
          days: { $sum: "$totalDays" }
        }
      }
    ]);

    const result: Record<string, { requests: number; days: number }> = {
      pending: { requests: 0, days: 0 },
      approved: { requests: 0, days: 0 },
      rejected: { requests: 0, days: 0 },
      cancelled: { requests: 0, days: 0 }
    };

    for (const row of rows) {
      result[row._id] = { requests: row.requests, days: row.days };
    }

    return result;
  }
}