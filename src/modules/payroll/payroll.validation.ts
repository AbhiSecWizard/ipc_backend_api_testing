import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createPayrollSchema = z.object({
  employeeId: objectIdSchema,
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  basicSalary: z.number().min(0),
  allowances: z.number().min(0).default(0),
  bonus: z.number().min(0).default(0),
  deductions: z.number().min(0).default(0),
  workingDays: z.number().min(0),
  presentDays: z.number().min(0),
  leaveDays: z.number().min(0).default(0),
  notes: z.string().trim().max(1500).optional()
}).refine(data => data.presentDays <= data.workingDays, {
  message: "Present days cannot exceed working days",
  path: ["presentDays"]
});

export const updatePayrollSchema = z.object({
  basicSalary: z.number().min(0).optional(),
  allowances: z.number().min(0).optional(),
  bonus: z.number().min(0).optional(),
  deductions: z.number().min(0).optional(),
  workingDays: z.number().min(0).optional(),
  presentDays: z.number().min(0).optional(),
  leaveDays: z.number().min(0).optional(),
  notes: z.string().trim().max(1500).optional()
});

export const payPayrollSchema = z.object({
  paymentDate: z.coerce.date().optional(),
  paymentMethod: z.enum(["bank_transfer", "upi", "cash", "cheque", "other"]),
  paymentReference: z.string().trim().max(150).optional()
});

export const payrollQuerySchema = z.object({
  employeeId: objectIdSchema.optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  status: z.enum(["draft", "approved", "paid", "cancelled"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const payrollIdSchema = z.object({
  id: objectIdSchema
});