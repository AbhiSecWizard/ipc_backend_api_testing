import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  listActivityLogs,
  getActivityLog
} from "./activity-log.controller.js";

const router = Router();

const querySchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  module: z.string().trim().max(60).optional(),
  action: z.string().trim().max(60).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

const idSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/)
});

router.use(authMiddleware);

router.get("/", validateQuery(querySchema), listActivityLogs);
router.get("/:id", validateParams(idSchema), getActivityLog);

export default router;