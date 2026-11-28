import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";
import { AttendanceService } from "./attendance.service.js";

export const createAttendance = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.create(req.body, req.user!.id);
  res.status(201).json({ success: true, message: "Attendance created", data: result });
});

export const listAttendance = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.list(req.query);
  res.json({ success: true, data: result });
});

export const getAttendance = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.getById(getRequiredParam(req, "id"));
  res.json({ success: true, data: result });
});

export const updateAttendance = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.update(getRequiredParam(req, "id"), req.body, req.user!.id);
  res.json({ success: true, message: "Attendance updated", data: result });
});

export const checkIn = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.checkIn(
    req.body.employeeId,
    req.body.attendanceDate,
    req.user!.id
  );
  res.json({ success: true, message: "Check-in recorded", data: result });
});

export const checkOut = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.checkOut(
    req.body.employeeId,
    req.body.attendanceDate,
    req.user!.id
  );
  res.json({ success: true, message: "Check-out recorded", data: result });
});

export const attendanceSummary = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.summary(
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined,
    req.query.employeeId ? String(req.query.employeeId) : undefined
  );
  res.json({ success: true, data: result });
});

export const deleteAttendance = asyncHandler(async (req: Request, res: Response) => {
  const result = await AttendanceService.delete(getRequiredParam(req, "id"));
  res.json({ success: true, ...result });
});