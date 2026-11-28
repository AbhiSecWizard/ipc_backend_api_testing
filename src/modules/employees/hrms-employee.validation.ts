import { z } from "zod";

const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid ID"
);

export const hrmsEmployeeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  designation: z.string().trim().optional(),
  status: z.enum(["Active", "Inactive"]).optional(),
  employmentType: z.string().trim().optional(),
  employeeCategory: z.enum([
    "permanent",
    "contract",
    "temporary",
    "intern"
  ]).optional(),
  isTechnician: z.enum(["true", "false"]).optional()
});

export const updateHrmsEmployeeSchema = z.object({
  department: z.string().trim().min(2).max(100).optional(),
  designation: z.string().trim().min(2).max(100).optional(),
  employmentType: z.string().trim().min(2).max(50).optional(),
  joiningDate: z.coerce.date().optional(),
  salary: z.number().min(0).optional(),
  status: z.enum(["Active", "Inactive"]).optional(),

  hrms: z.object({
    employeeCategory: z.enum([
      "permanent",
      "contract",
      "temporary",
      "intern"
    ]).optional(),

    reportingManager: objectIdSchema.nullable().optional(),

    workLocation: z.string().trim().max(200).optional(),

    probationEndDate: z.coerce.date().nullable().optional(),

    confirmationDate: z.coerce.date().nullable().optional(),

    noticePeriodDays: z.number().int().min(0).max(365).optional(),

    emergencyContact: z.object({
      name: z.string().trim().max(100).optional(),
      relationship: z.string().trim().max(50).optional(),
      phone: z.string().trim().max(30).optional()
    }).optional()
  }).optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required"
);

export const employeeDocumentSchema = z.object({
  documentType: z.enum([
    "identity",
    "address",
    "education",
    "experience",
    "offer_letter",
    "appointment_letter",
    "other"
  ]),
  documentName: z.string().trim().min(2).max(150),
  documentUrl: z.string().trim().url().max(1000)
});

export const employeeIdSchema = z.object({
  id: objectIdSchema
});