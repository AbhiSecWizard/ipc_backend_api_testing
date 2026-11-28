import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID");

const serviceTypeSchema = z.enum([
  "Residential",
  "Commercial",
  "Both",
]);

const serviceStatusSchema = z.enum([
  "Active",
  "Inactive",
]);

export const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(150),

  categoryId: objectIdSchema,

  description: z.string().trim().max(2000).optional(),

  price: z.number().min(0),

  durationMinutes: z.number().int().min(1).max(1440),

  serviceType: serviceTypeSchema,

  productIds: z.array(objectIdSchema).default([]),

  status: serviceStatusSchema.default("Active"),
});

export const updateServiceSchema =
  createServiceSchema.partial();

export const serviceIdParamSchema = z.object({
  id: objectIdSchema,
});

export const serviceListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().optional(),

  categoryId: objectIdSchema.optional(),

  serviceType: serviceTypeSchema.optional(),

  status: serviceStatusSchema.optional(),
});

export const createServiceCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),

  description: z.string().trim().max(1000).optional(),

  status: serviceStatusSchema.default("Active"),
});

export const updateServiceCategorySchema =
  createServiceCategorySchema.partial();

export const serviceCategoryIdParamSchema = z.object({
  id: objectIdSchema,
});