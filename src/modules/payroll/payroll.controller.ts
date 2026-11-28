import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";
import { PayrollService } from "./payroll.service.js";

export const createPayroll = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.create(req.body, req.user!.id);
  res.status(201).json({ success: true, message: "Payroll created", data: result });
});

export const listPayroll = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.list(req.query);
  res.json({ success: true, data: result });
});

export const getPayroll = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.getById(getRequiredParam(req, "id"));
  res.json({ success: true, data: result });
});

export const updatePayroll = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.update(getRequiredParam(req, "id"), req.body);
  res.json({ success: true, message: "Payroll updated", data: result });
});

export const approvePayroll = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.approve(getRequiredParam(req, "id"), req.user!.id);
  res.json({ success: true, message: "Payroll approved", data: result });
});

export const markPayrollPaid = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.markPaid(getRequiredParam(req, "id"), req.body, req.user!.id);
  res.json({ success: true, message: "Payroll marked as paid", data: result });
});

export const cancelPayroll = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.cancel(getRequiredParam(req, "id"));
  res.json({ success: true, message: "Payroll cancelled", data: result });
});

export const payrollSummary = asyncHandler(async (req: Request, res: Response) => {
  const result = await PayrollService.summary(
    req.query.month ? Number(req.query.month) : undefined,
    req.query.year ? Number(req.query.year) : undefined
  );
  res.json({ success: true, data: result });
});