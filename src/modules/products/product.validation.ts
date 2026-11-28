import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

const optionalText = (max: number) =>
  z.string().trim().max(max).optional();

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(150),

  sku: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),

  brand: optionalText(100),
  description: optionalText(1000),

  productType: objectIdSchema,

  unit: z.string().trim().min(1).max(30),

  purchasePrice: z.number().min(0),
  sellingPrice: z.number().min(0),

  gstRate: z.number().min(0).max(100).optional(),

  minimumStockLevel: z.number().min(0).optional(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .omit({ sku: true })
  .extend({
    sku: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[a-zA-Z0-9_-]+$/)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const productStatusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  status: z
    .enum(["active", "inactive", "archived"])
    .optional(),

  productType: objectIdSchema.optional(),

  sortBy: z
    .enum(["name", "createdAt", "sellingPrice"])
    .default("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const productIdSchema = z.object({
  id: objectIdSchema,
});
