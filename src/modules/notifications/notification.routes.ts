import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  createNotification,
  listNotifications,
  unreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification
} from "./notification.controller.js";
import {
  createNotificationSchema,
  notificationQuerySchema,
  notificationIdSchema
} from "./notification.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/unread-count", unreadNotificationCount);
router.get("/", validateQuery(notificationQuerySchema), listNotifications);
router.post("/", validateBody(createNotificationSchema), createNotification);
router.patch("/mark-all-read", markAllNotificationsRead);
router.patch("/:id/read", validateParams(notificationIdSchema), markNotificationRead);
router.delete("/:id", validateParams(notificationIdSchema), deleteNotification);

export default router;