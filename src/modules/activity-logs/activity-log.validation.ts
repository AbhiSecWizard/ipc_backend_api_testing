import { z } from "zod";

export const activityLogQuerySchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  module: z.string().trim().max(60).optional(),
  action: z.string().trim().max(60).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const activityLogIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/)
});
