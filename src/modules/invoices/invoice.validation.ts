import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

const invoiceItemSchema = z.object({
  itemType: z.enum(["service", "product", "other"]),

  referenceId: objectIdSchema.optional(),

  description: z.string().trim().min(2).max(250),

  quantity: z.number().positive(),

  unit: z.string().trim().max(30).optional(),

  unitPrice: z.number().min(0),

  discountAmount: z.number().min(0).optional(),

  taxRate: z.number().min(0).max(100).optional(),
});

export const createInvoiceSchema = z
  .object({
    customer: objectIdSchema,

    booking: objectIdSchema.optional(),

    items: z.array(invoiceItemSchema).min(1).max(100),

    invoiceDate: z.string().date().optional(),

    dueDate: z.string().date(),

    notes: z.string().trim().max(1000).optional(),

    termsAndConditions: z.string().trim().max(2000).optional(),
  })
  .refine(
    (data) =>
      !data.invoiceDate || data.dueDate >= data.invoiceDate,
    {
      message: "Due date cannot be before invoice date",
      path: ["dueDate"],
    }
  );

export const updateInvoiceSchema = z
  .object({
    items: z.array(invoiceItemSchema).min(1).max(100).optional(),

    invoiceDate: z.string().date().optional(),

    dueDate: z.string().date().optional(),

    notes: z.string().trim().max(1000).optional(),

    termsAndConditions: z.string().trim().max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const invoiceIdSchema = z.object({
  id: objectIdSchema,
});

export const invoiceListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(100).optional(),

    customer: objectIdSchema.optional(),

    booking: objectIdSchema.optional(),

    status: z
      .enum([
        "draft",
        "issued",
        "partially_paid",
        "paid",
        "overdue",
        "cancelled",
      ])
      .optional(),

    from: z.string().date().optional(),

    to: z.string().date().optional(),

    sortBy: z
      .enum(["invoiceDate", "dueDate", "totalAmount", "createdAt"])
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

export const cancelInvoiceSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

export const customerInvoiceParamsSchema = z.object({
  customerId: objectIdSchema,
});