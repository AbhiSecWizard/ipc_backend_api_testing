import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

const referenceTypeSchema = z.enum([
  "purchase",
  "job_card",
  "manual",
  "other",
]);

export const stockMovementSchema = z.object({
  product: objectIdSchema,

  quantity: z.number().positive(),

  reason: z.string().trim().min(3).max(500),

  referenceType: referenceTypeSchema.optional(),

  referenceId: objectIdSchema.optional(),
});

export const stockAdjustmentSchema = z.object({
  product: objectIdSchema,

  newQuantity: z.number().min(0),

  reason: z.string().trim().min(3).max(500),
});

export const inventoryListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  stockStatus: z
    .enum(["low_stock", "in_stock", "out_of_stock"])
    .optional(),

  sortBy: z
    .enum(["quantityAvailable", "createdAt", "updatedAt"])
    .default("updatedAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const inventoryMovementQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    product: objectIdSchema.optional(),

    type: z
      .enum(["stock_in", "stock_out", "adjustment"])
      .optional(),

    from: z.string().date().optional(),

    to: z.string().date().optional(),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .refine(
    (data) => !data.from || !data.to || data.from <= data.to,
    {
      message: "From date must be before or equal to the to date",
      path: ["to"],
    }
  );

export const inventoryProductIdSchema = z.object({
  productId: objectIdSchema,
});

export const inventoryMovementIdSchema = z.object({
  id: objectIdSchema,
});