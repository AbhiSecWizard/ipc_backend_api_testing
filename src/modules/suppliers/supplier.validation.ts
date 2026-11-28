import { z } from "zod";

const addressSchema = z.object({
  street: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(15).optional(),
  country: z.string().trim().max(100).optional(),
});

export const createSupplierSchema = z.object({
  name: z.string().trim().min(2).max(150),

  companyName: z.string().trim().max(150).optional(),

  contactPerson: z.string().trim().max(100).optional(),

  phone: z.string().trim().min(5).max(20),

  alternatePhone: z.string().trim().max(20).optional(),

  email: z.string().trim().email().max(150).optional(),

  gstin: z
    .string()
    .trim()
    .length(15)
    .regex(/^[0-9A-Z]{15}$/)
    .optional(),

  address: addressSchema.optional(),

  paymentTerms: z.string().trim().max(200).optional(),

  notes: z.string().trim().max(1000).optional(),
});

export const updateSupplierSchema = createSupplierSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const supplierIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/),
});

export const supplierListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  status: z.enum(["active", "inactive", "archived"]).optional(),

  sortBy: z
    .enum(["name", "createdAt", "updatedAt"])
    .default("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const supplierStatusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});