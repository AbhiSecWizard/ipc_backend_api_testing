import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";
import { LeaveService } from "./leave.service.js";

export const createLeave = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.create(req.body, req.user!.id);
  res.status(201).json({ success: true, message: "Leave request submitted", data: result });
});

export const listLeaves = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.list(req.query);
  res.json({ success: true, data: result });
});

export const getLeave = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.getById(getRequiredParam(req, "id"));
  res.json({ success: true, data: result });
});

export const approveLeave = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.review(getRequiredParam(req, "id"), "approved", req.body.remarks, req.user!.id);
  res.json({ success: true, message: "Leave approved", data: result });
});

export const rejectLeave = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.review(getRequiredParam(req, "id"), "rejected", req.body.remarks, req.user!.id);
  res.json({ success: true, message: "Leave rejected", data: result });
});

export const cancelLeave = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.cancel(getRequiredParam(req, "id"), req.user!.id);
  res.json({ success: true, message: "Leave cancelled", data: result });
});

export const leaveSummary = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeaveService.summary(
    req.query.employeeId ? String(req.query.employeeId) : undefined
  );
  res.json({ success: true, data: result });
});