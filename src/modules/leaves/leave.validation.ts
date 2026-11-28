import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createLeaveSchema = z.object({
  employeeId: objectIdSchema,
  leaveType: z.enum(["casual", "sick", "earned", "unpaid", "other"]),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().trim().min(3).max(1500)
}).refine(data => data.endDate >= data.startDate, {
  message: "End date must be on or after start date",
  path: ["endDate"]
});

export const reviewLeaveSchema = z.object({
  remarks: z.string().trim().max(1000).optional()
});

export const leaveQuerySchema = z.object({
  employeeId: objectIdSchema.optional(),
  status: z.enum(["pending", "approved", "rejected", "cancelled"]).optional(),
  leaveType: z.enum(["casual", "sick", "earned", "unpaid", "other"]).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const leaveIdSchema = z.object({
  id: objectIdSchema
});