
import { z } from "zod";

import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  COMPLAINT_TIMELINE_KINDS
} from "../../database/models/complaint.model.js";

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

const imageSchema = z
  .string()
  .url()
  .max(2048)
  .refine(
    (value) => {
      const protocol = new URL(value).protocol;
      return protocol === "https:" || protocol === "http:";
    },
    "Image must be an HTTP or HTTPS URL"
  );

export const createComplaintSchema = z.object({
  customerId: objectIdSchema,

  bookingId: objectIdSchema.optional(),

  subject: z.string().trim().min(3).max(200),

  category: z.enum(COMPLAINT_CATEGORIES),

  description: z.string().trim().min(5).max(5000),

  images: z.array(imageSchema).max(10).default([]),

  priority: z.enum(COMPLAINT_PRIORITIES).default("Medium"),

  status: z.enum(COMPLAINT_STATUSES).default("Open"),

  assignedTo: objectIdSchema.optional()
}).strict();

export const updateComplaintSchema = z.object({
  subject: z.string().trim().min(3).max(200).optional(),

  category: z.enum(COMPLAINT_CATEGORIES).optional(),

  description: z.string().trim().min(5).max(5000).optional(),

  images: z.array(imageSchema).max(10).optional(),

  priority: z.enum(COMPLAINT_PRIORITIES).optional(),

  resolution: z.string().trim().max(5000).optional()
})
.strict()
.refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export const updateComplaintStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),

  note: z.string().trim().max(2000).optional()
}).strict();

export const assignComplaintSchema = z.object({
  assignedTo: objectIdSchema.nullable()
}).strict();

export const complaintTimelineSchema = z.object({
  text: z.string().trim().min(2).max(2000),

  kind: z.enum([
    "internal",
    "note",
    "resolution",
    "followup"
  ])
}).strict();

export const complaintIdParamSchema = z.object({
  id: objectIdSchema
});

export const complaintQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  search: z.string().trim().max(100).optional(),

  status: z.enum(COMPLAINT_STATUSES).optional(),

  priority: z.enum(COMPLAINT_PRIORITIES).optional(),

  category: z.enum(COMPLAINT_CATEGORIES).optional(),

  customerId: objectIdSchema.optional(),

  assignedTo: objectIdSchema.optional(),

  from: dateSchema.optional(),

  to: dateSchema.optional(),

  sortBy: z.enum([
    "date",
    "createdAt",
    "updatedAt"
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
