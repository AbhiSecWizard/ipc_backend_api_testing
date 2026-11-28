import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const createProductTypeSchema = z.object({
  name: z.string().trim().min(2).max(100),

  description: z.string().trim().max(500).optional(),

  parent: objectIdSchema.nullable().optional(),
});

export const updateProductTypeSchema = createProductTypeSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const productTypeStatusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

export const productTypeListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  status: z
    .enum(["active", "inactive", "archived"])
    .optional(),

  parent: objectIdSchema.optional(),
});

export const productTypeIdSchema = z.object({
  id: objectIdSchema,
});
