import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { ActivityLogService } from "./activity-log.service.js";

export const listActivityLogs = asyncHandler(async (req: Request, res: Response) => {
  const result = await ActivityLogService.list(req.query);
  res.json({ success: true, data: result });
});

export const getActivityLog = asyncHandler(async (req: Request, res: Response) => {
  const result = await ActivityLogService.getById(req.params.id);
  res.json({ success: true, data: result });
});