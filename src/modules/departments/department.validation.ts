import { z } from "zod";

const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid ID"
);

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
  departmentHead: objectIdSchema.optional(),
  parentDepartment: objectIdSchema.optional(),
  status: z.enum(["active", "inactive"]).optional()
});

export const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  departmentHead: objectIdSchema.nullable().optional(),
  parentDepartment: objectIdSchema.nullable().optional(),
  status: z.enum(["active", "inactive"]).optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required"
);

export const departmentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(["active", "inactive"]).optional()
});