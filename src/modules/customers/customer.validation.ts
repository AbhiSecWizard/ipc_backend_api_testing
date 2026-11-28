import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .min(10)
  .max(20)
  .regex(
    /^[+\d\s()-]+$/,
    "Phone number contains invalid characters"
  );

const addressSchema = z.object({
  addressLine1: z.string().trim().min(2).max(150),
  addressLine2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(100).default("India")
}).strict();

const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .optional()
  .or(z.literal(""));

const gstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
    "Invalid GSTIN format"
  )
  .optional()
  .or(z.literal(""));

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(150),

  customerType: z
    .enum(["individual", "business"])
    .default("individual"),

  phone: phoneSchema,

  email: emailSchema,

  address: addressSchema,

  gstin: gstinSchema,

  notes: z.string().trim().max(2000).optional()
}).strict();

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),

  customerType: z
    .enum(["individual", "business"])
    .optional(),

  phone: phoneSchema.optional(),

  email: emailSchema,

  address: addressSchema.partial().optional(),

  gstin: gstinSchema,

  notes: z.string().trim().max(2000).optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field must be provided"
);

export const updateCustomerStatusSchema = z.object({
  status: z.enum(["active", "inactive", "archived"])
}).strict();

export const customerListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  search: z.string().trim().max(100).optional(),

  status: z
    .enum(["active", "inactive", "archived"])
    .optional(),

  customerType: z
    .enum(["individual", "business"])
    .optional(),

  sortBy: z
    .enum(["createdAt", "name", "customerCode"])
    .default("createdAt"),

  sortOrder: z
    .enum(["asc", "desc"])
    .default("desc")
}).strict();

export const customerBookingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();
