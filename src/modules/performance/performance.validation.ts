import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

const goalSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).default("not_started")
});

export const createPerformanceSchema = z.object({
  employeeId: objectIdSchema,
  reviewerId: objectIdSchema,
  reviewPeriodStart: z.coerce.date(),
  reviewPeriodEnd: z.coerce.date(),
  overallRating: z.number().min(1).max(5),
  qualityOfWork: z.number().min(1).max(5).optional(),
  productivity: z.number().min(1).max(5).optional(),
  communication: z.number().min(1).max(5).optional(),
  teamwork: z.number().min(1).max(5).optional(),
  strengths: z.string().trim().max(2000).optional(),
  improvementAreas: z.string().trim().max(2000).optional(),
  reviewerComments: z.string().trim().max(3000).optional(),
  goals: z.array(goalSchema).max(30).default([])
}).refine(data => data.reviewPeriodEnd >= data.reviewPeriodStart, {
  message: "Review period end must be on or after its start",
  path: ["reviewPeriodEnd"]
});

export const updatePerformanceSchema = z.object({
  overallRating: z.number().min(1).max(5).optional(),
  qualityOfWork: z.number().min(1).max(5).optional(),
  productivity: z.number().min(1).max(5).optional(),
  communication: z.number().min(1).max(5).optional(),
  teamwork: z.number().min(1).max(5).optional(),
  strengths: z.string().trim().max(2000).optional(),
  improvementAreas: z.string().trim().max(2000).optional(),
  reviewerComments: z.string().trim().max(3000).optional(),
  employeeComments: z.string().trim().max(3000).optional(),
  goals: z.array(goalSchema).max(30).optional()
});

export const performanceQuerySchema = z.object({
  employeeId: objectIdSchema.optional(),
  reviewerId: objectIdSchema.optional(),
  status: z.enum(["draft", "published"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const performanceIdSchema = z.object({
  id: objectIdSchema
});