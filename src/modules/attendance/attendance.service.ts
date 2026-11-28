import mongoose, { Types } from "mongoose";
import { Attendance } from "../../database/models/attendance.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { AppError } from "../../shared/errors/app-error.js";

const startOfDay = (date: Date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const endOfDay = (date: Date) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

export class AttendanceService {
  static async create(data: any, userId: string) {
    const employee = await Employee.findOne({
      _id: data.employeeId,
      isDeleted: false,
      status: "Active"
    });

    if (!employee) {
      throw new AppError("Active employee not found", 404);
    }

    const attendanceDate = startOfDay(data.attendanceDate);

    const existing = await Attendance.findOne({
      employee: employee._id,
      attendanceDate
    });

    if (existing) {
      throw new AppError("Attendance already exists for this employee and date", 409);
    }

    return Attendance.create({
      employee: employee._id,
      attendanceDate,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      status: data.status,
      notes: data.notes,
      source: "manual",
      createdBy: new Types.ObjectId(userId)
    });
  }

  static async list(query: any) {
    const filter: Record<string, any> = {};

    if (query.employeeId) filter.employee = query.employeeId;
    if (query.status) filter.status = query.status;

    if (query.from || query.to) {
      filter.attendanceDate = {};
      if (query.from) filter.attendanceDate.$gte = startOfDay(query.from);
      if (query.to) filter.attendanceDate.$lte = endOfDay(query.to);
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      Attendance.find(filter)
        .populate("employee", "employeeCode name mobile department designation")
        .sort({ attendanceDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Attendance.countDocuments(filter)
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
    const attendance = await Attendance.findById(id)
      .populate("employee", "employeeCode name mobile department designation");

    if (!attendance) throw new AppError("Attendance record not found", 404);
    return attendance;
  }

  static async update(id: string, data: any, userId: string) {
    const attendance = await Attendance.findById(id);
    if (!attendance) throw new AppError("Attendance record not found", 404);

    if (data.checkIn && attendance.checkOut && data.checkIn > attendance.checkOut) {
      throw new AppError("Check-in cannot be after check-out", 400);
    }

    if (data.checkOut && attendance.checkIn && data.checkOut < attendance.checkIn) {
      throw new AppError("Check-out cannot be before check-in", 400);
    }

    Object.assign(attendance, data);
    attendance.updatedBy = new Types.ObjectId(userId);

    await attendance.save();
    return attendance;
  }

  static async checkIn(employeeId: string, date: Date | undefined, userId: string) {
    const employee = await Employee.findOne({
      _id: employeeId,
      isDeleted: false,
      status: "Active"
    });

    if (!employee) throw new AppError("Active employee not found", 404);

    const attendanceDate = startOfDay(date ?? new Date());

    let attendance = await Attendance.findOne({
      employee: employee._id,
      attendanceDate
    });

    if (attendance?.checkIn) {
      throw new AppError("Employee has already checked in", 409);
    }

    if (!attendance) {
      attendance = new Attendance({
        employee: employee._id,
        attendanceDate,
        status: "present",
        source: "self",
        createdBy: new Types.ObjectId(userId)
      });
    }

    attendance.checkIn = new Date();
    attendance.updatedBy = new Types.ObjectId(userId);
    await attendance.save();

    return attendance;
  }

  static async checkOut(employeeId: string, date: Date | undefined, userId: string) {
    const attendanceDate = startOfDay(date ?? new Date());

    const attendance = await Attendance.findOne({
      employee: employeeId,
      attendanceDate
    });

    if (!attendance || !attendance.checkIn) {
      throw new AppError("Employee must check in before checking out", 400);
    }

    if (attendance.checkOut) {
      throw new AppError("Employee has already checked out", 409);
    }

    attendance.checkOut = new Date();
    attendance.updatedBy = new Types.ObjectId(userId);
    await attendance.save();

    return attendance;
  }

  static async summary(from?: Date, to?: Date, employeeId?: string) {
    const match: Record<string, any> = {};

    if (employeeId) match.employee = new Types.ObjectId(employeeId);

    if (from || to) {
      match.attendanceDate = {};
      if (from) match.attendanceDate.$gte = startOfDay(from);
      if (to) match.attendanceDate.$lte = endOfDay(to);
    }

    const [result] = await Attendance.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const counts: Record<string, number> = {
      present: 0,
      absent: 0,
      half_day: 0,
      leave: 0,
      holiday: 0
    };

    const rows = await Attendance.aggregate([
      { $match: match },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    for (const row of rows) counts[row._id] = row.count;

    return {
      ...counts,
      total: Object.values(counts).reduce((sum, value) => sum + value, 0)
    };
  }

  static async delete(id: string) {
    const attendance = await Attendance.findByIdAndDelete(id);
    if (!attendance) throw new AppError("Attendance record not found", 404);
    return { message: "Attendance record deleted successfully" };
  }
}