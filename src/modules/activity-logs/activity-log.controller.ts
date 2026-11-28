import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";
import { ActivityLogService } from "./activity-log.service.js";
import { activityLogQuerySchema } from "./activity-log.validation.js";

export const listActivityLogs = asyncHandler(async (req: Request, res: Response) => {
  const result = await ActivityLogService.list(
    getValidatedQuery(req, activityLogQuerySchema)
  );
  res.json({ success: true, data: result });
});

export const getActivityLog = asyncHandler(async (req: Request, res: Response) => {
  const result = await ActivityLogService.getById(
    getRequiredParam(req, "id")
  );
  res.json({ success: true, data: result });
});