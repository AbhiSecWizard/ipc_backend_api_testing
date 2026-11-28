
import { z } from "zod";

import {
  JOB_CARD_STATUSES,
  JOB_CARD_PRIORITIES
} from "../../database/models/job-card.model.js";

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

export const createJobCardSchema = z.object({
  bookingId: objectIdSchema,

  priority: z.enum(JOB_CARD_PRIORITIES).default("Normal"),

  issueDescription: z.string().trim().max(3000).optional(),

  workDescription: z.string().trim().max(5000).optional(),

  internalNotes: z.string().trim().max(5000).optional()
}).strict();

export const updateJobCardSchema = z.object({
  priority: z.enum(JOB_CARD_PRIORITIES).optional(),

  issueDescription: z.string().trim().max(3000).optional(),

  diagnosis: z.string().trim().max(5000).optional(),

  workDescription: z.string().trim().max(5000).optional(),

  workPerformed: z.string().trim().max(5000).optional(),

  internalNotes: z.string().trim().max(5000).optional()
})
.strict()
.refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export const updateJobCardStatusSchema = z.object({
  status: z.enum(JOB_CARD_STATUSES),

  note: z.string().trim().min(3).max(2000),

  completionNotes: z.string().trim().max(3000).optional()
}).strict();

export const assignJobTechnicianSchema = z.object({
  technicianId: objectIdSchema
}).strict();

export const addJobProgressSchema = z.object({
  note: z.string().trim().min(3).max(2000)
}).strict();

export const jobCardIdParamSchema = z.object({
  id: objectIdSchema
}).strict();

export const jobCardListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  search: z.string().trim().max(100).optional(),

  status: z.enum(JOB_CARD_STATUSES).optional(),

  priority: z.enum(JOB_CARD_PRIORITIES).optional(),

  technicianId: objectIdSchema.optional(),

  customerId: objectIdSchema.optional(),

  bookingId: objectIdSchema.optional(),

  from: dateSchema.optional(),

  to: dateSchema.optional(),

  sortBy: z.enum([
    "createdAt",
    "updatedAt",
    "jobCardCode"
  ]).default("createdAt"),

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
