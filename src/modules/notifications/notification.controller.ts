import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";
import { NotificationService } from "./notification.service.js";

export const createNotification = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.create(req.body);
  res.status(201).json({ success: true, message: "Notification created", data: result });
});

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.list(req.user!.id, req.query);
  res.json({ success: true, data: result });
});

export const unreadNotificationCount = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.unreadCount(req.user!.id);
  res.json({ success: true, data: result });
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.markRead(getRequiredParam(req, "id"), req.user!.id);
  res.json({ success: true, message: "Notification marked as read", data: result });
});

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.markAllRead(req.user!.id);
  res.json({ success: true, data: result });
});

export const deleteNotification = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.delete(getRequiredParam(req, "id"), req.user!.id);
  res.json({ success: true, ...result });
});