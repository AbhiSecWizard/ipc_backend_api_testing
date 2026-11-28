import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

const purchaseItemSchema = z.object({
  product: objectIdSchema,

  quantity: z.number().positive(),

  unitCost: z.number().min(0),

  gstRate: z.number().min(0).max(100).optional(),

  discountAmount: z.number().min(0).optional(),
});

export const createPurchaseSchema = z.object({
  supplier: objectIdSchema,

  items: z.array(purchaseItemSchema).min(1).max(100),

  orderDate: z.string().date().optional(),

  expectedDeliveryDate: z.string().date().optional(),

  notes: z.string().trim().max(1000).optional(),
});

export const updatePurchaseSchema = z
  .object({
    supplier: objectIdSchema.optional(),

    items: z.array(purchaseItemSchema).min(1).max(100).optional(),

    orderDate: z.string().date().optional(),

    expectedDeliveryDate: z
      .string()
      .date()
      .nullable()
      .optional(),

    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const purchaseIdSchema = z.object({
  id: objectIdSchema,
});

export const purchaseListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(100).optional(),

    supplier: objectIdSchema.optional(),

    status: z
      .enum([
        "draft",
        "ordered",
        "partially_received",
        "received",
        "cancelled",
      ])
      .optional(),

    from: z.string().date().optional(),

    to: z.string().date().optional(),

    sortBy: z
      .enum(["orderDate", "createdAt", "totalAmount"])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .refine(
    (data) => !data.from || !data.to || data.from <= data.to,
    {
      message: "From date must be before or equal to the to date",
      path: ["to"],
    }
  );

export const receivePurchaseSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: objectIdSchema,
        quantity: z.number().positive(),
      })
    )
    .min(1),

  notes: z.string().trim().max(500).optional(),
});

export const purchaseStatusSchema = z.object({
  status: z.enum(["ordered", "cancelled"]),
});