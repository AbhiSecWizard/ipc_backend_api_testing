import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9_-]+$/),
  description: z.string().trim().max(500).optional(),
  permissions: z.array(objectIdSchema).max(200).default([])
});

export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  permissions: z.array(objectIdSchema).max(200).optional(),
  isActive: z.boolean().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided"
});

export const createPermissionSchema = z.object({
  module: z.string().trim().min(2).max(60).regex(/^[a-z0-9_-]+$/),
  action: z.string().trim().min(2).max(60).regex(/^[a-z0-9_-]+$/),
  description: z.string().trim().max(300).optional()
});

export const roleIdSchema = z.object({
  id: objectIdSchema
});