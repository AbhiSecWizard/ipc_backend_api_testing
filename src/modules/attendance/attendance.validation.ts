import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createAttendanceSchema = z.object({
  employeeId: objectIdSchema,
  attendanceDate: z.coerce.date(),
  checkIn: z.coerce.date().optional(),
  checkOut: z.coerce.date().optional(),
  status: z.enum(["present", "absent", "half_day", "leave", "holiday"]).default("present"),
  notes: z.string().trim().max(1000).optional()
}).refine(
  data => !data.checkIn || !data.checkOut || data.checkOut >= data.checkIn,
  { message: "Check-out must be after check-in", path: ["checkOut"] }
);

export const updateAttendanceSchema = z.object({
  checkIn: z.coerce.date().optional(),
  checkOut: z.coerce.date().optional(),
  status: z.enum(["present", "absent", "half_day", "leave", "holiday"]).optional(),
  notes: z.string().trim().max(1000).optional()
}).refine(
  data => !data.checkIn || !data.checkOut || data.checkOut >= data.checkIn,
  { message: "Check-out must be after check-in", path: ["checkOut"] }
);

export const attendanceQuerySchema = z.object({
  employeeId: objectIdSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  status: z.enum(["present", "absent", "half_day", "leave", "holiday"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).refine(
  data => !data.from || !data.to || data.to >= data.from,
  { message: "End date must be after start date", path: ["to"] }
);

export const attendanceIdSchema = z.object({
  id: objectIdSchema
});

export const attendanceCheckInSchema = z.object({
  employeeId: objectIdSchema,
  attendanceDate: z.coerce.date().optional()
});

export const attendanceCheckOutSchema = z.object({
  employeeId: objectIdSchema,
  attendanceDate: z.coerce.date().optional()
});