import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";
import { PerformanceService } from "./performance.service.js";

export const createPerformance = asyncHandler(async (req: Request, res: Response) => {
  const result = await PerformanceService.create(req.body, req.user!.id);
  res.status(201).json({ success: true, message: "Performance review created", data: result });
});

export const listPerformance = asyncHandler(async (req: Request, res: Response) => {
  const result = await PerformanceService.list(req.query);
  res.json({ success: true, data: result });
});

export const getPerformance = asyncHandler(async (req: Request, res: Response) => {
  const result = await PerformanceService.getById(getRequiredParam(req, "id"));
  res.json({ success: true, data: result });
});

export const updatePerformance = asyncHandler(async (req: Request, res: Response) => {
  const result = await PerformanceService.update(getRequiredParam(req, "id"), req.body);
  res.json({ success: true, message: "Performance review updated", data: result });
});

export const publishPerformance = asyncHandler(async (req: Request, res: Response) => {
  const result = await PerformanceService.publish(getRequiredParam(req, "id"));
  res.json({ success: true, message: "Performance review published", data: result });
});

export const addEmployeeComments = asyncHandler(async (req: Request, res: Response) => {
  const result = await PerformanceService.addEmployeeComments(
    getRequiredParam(req, "id"),
    req.user!.id,
    req.body.employeeComments
  );
  res.json({ success: true, message: "Employee comments saved", data: result });
});