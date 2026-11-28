import { z } from "zod";
import { BOOKING_STATUSES } from
  "../../database/models/booking.model.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date");

const timeSchema = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "Time must be in HH:mm format"
  );

export const createBookingSchema = z.object({
  customerId: objectIdSchema,
  serviceId: objectIdSchema,

  date: dateSchema,
  time: timeSchema,

  address: z.string().trim().min(5).max(1000),

  discount: z.number().min(0).optional(),

  notes: z.string().trim().max(2000).optional(),
});

export const updateBookingSchema = z.object({
  customerId: objectIdSchema.optional(),
  serviceId: objectIdSchema.optional(),

  date: dateSchema.optional(),
  time: timeSchema.optional(),

  address: z.string().trim().min(5).max(1000).optional(),

  discount: z.number().min(0).optional(),

  notes: z.string().trim().max(2000).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required"
);

export const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
});

export const bookingIdParamSchema = z.object({
  id: objectIdSchema,
});

export const bookingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().optional(),

  status: z.enum(BOOKING_STATUSES).optional(),

  serviceId: objectIdSchema.optional(),
  technicianId: objectIdSchema.optional(),

  from: dateSchema.optional(),
  to: dateSchema.optional(),

  sortBy: z.enum(["date", "createdAt"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
}).refine(
  (data) => !data.from || !data.to || data.from <= data.to,
  {
    message: "From date cannot be after To date",
    path: ["from"],
  }
);