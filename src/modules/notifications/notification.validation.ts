import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createNotificationSchema = z.object({
  recipientId: objectIdSchema,
  title: z.string().trim().min(2).max(150),
  message: z.string().trim().min(2).max(1000),
  type: z.enum([
    "booking",
    "payment",
    "invoice",
    "complaint",
    "inventory",
    "leave",
    "payroll",
    "system",
    "general"
  ]).default("general"),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  entityType: z.string().trim().max(100).optional(),
  entityId: objectIdSchema.optional(),
  actionUrl: z.string().trim().max(500).optional(),
  expiresAt: z.coerce.date().optional()
});

export const notificationQuerySchema = z.object({
  isRead: z.enum(["true", "false"]).optional(),
  type: z.enum([
    "booking",
    "payment",
    "invoice",
    "complaint",
    "inventory",
    "leave",
    "payroll",
    "system",
    "general"
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const notificationIdSchema = z.object({
  id: objectIdSchema
});