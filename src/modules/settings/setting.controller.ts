import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { SettingService } from "./setting.service.js";

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  const result = await SettingService.get();

  res.json({
    success: true,
    data: result
  });
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const result = await SettingService.update(req.body, req.user!.id);

  res.json({
    success: true,
    message: "System settings updated successfully",
    data: result
  });
});