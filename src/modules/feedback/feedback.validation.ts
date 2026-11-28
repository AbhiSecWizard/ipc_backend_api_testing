
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID");

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date");

const ratingSchema = z
  .number()
  .int()
  .min(1)
  .max(5);

export const createFeedbackSchema = z.object({
  customerId: objectIdSchema,

  serviceId: objectIdSchema,

  bookingId: objectIdSchema.optional(),

  rating: ratingSchema,

  comment: z.string().trim().min(2).max(5000),

  date: dateSchema
}).strict();

export const updateFeedbackSchema = z.object({
  customerId: objectIdSchema.optional(),

  serviceId: objectIdSchema.optional(),

  bookingId: objectIdSchema.nullable().optional(),

  rating: ratingSchema.optional(),

  comment: z.string().trim().min(2).max(5000).optional(),

  date: dateSchema.optional()
})
.strict()
.refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export const feedbackIdParamSchema = z.object({
  id: objectIdSchema
});

export const feedbackQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  search: z.string().trim().max(100).optional(),

  rating: z.coerce.number().int().min(1).max(5).optional(),

  serviceId: objectIdSchema.optional(),

  customerId: objectIdSchema.optional(),

  from: dateSchema.optional(),

  to: dateSchema.optional(),

  sortBy: z.enum(["date", "createdAt"]).default("date"),

  sortOrder: z.enum(["asc", "desc"]).default("desc")
})
.strict()
.refine(
  (data) => !data.from || !data.to || data.from <= data.to,
  {
    message: "From date cannot be after To date",
    path: ["from"]
  }
);
