import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createDocumentSchema = z.object({
  employeeId: objectIdSchema,
  documentType: z.enum([
    "identity",
    "address",
    "education",
    "experience",
    "offer_letter",
    "appointment_letter",
    "salary_slip",
    "other"
  ]),
  documentName: z.string().trim().min(2).max(200),
  fileUrl: z.string().url().max(2000),
  fileName: z.string().trim().max(255).optional(),
  mimeType: z.string().trim().max(150).optional(),
  fileSize: z.number().min(0).optional(),
  issueDate: z.coerce.date().optional(),
  expiryDate: z.coerce.date().optional()
}).refine(
  data => !data.issueDate || !data.expiryDate || data.expiryDate >= data.issueDate,
  { message: "Expiry date cannot be before issue date", path: ["expiryDate"] }
);

export const verifyDocumentSchema = z.object({
  decision: z.enum(["verified", "rejected"]),
  remarks: z.string().trim().max(1000).optional()
});

export const documentQuerySchema = z.object({
  employeeId: objectIdSchema.optional(),
  documentType: z.enum([
    "identity",
    "address",
    "education",
    "experience",
    "offer_letter",
    "appointment_letter",
    "salary_slip",
    "other"
  ]).optional(),
  verificationStatus: z.enum(["pending", "verified", "rejected"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const documentIdSchema = z.object({
  id: objectIdSchema
});