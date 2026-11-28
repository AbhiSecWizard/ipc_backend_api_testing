import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  listActivityLogs,
  getActivityLog
} from "./activity-log.controller.js";
import {
  activityLogIdParamSchema,
  activityLogQuerySchema
} from "./activity-log.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/", validateQuery(activityLogQuerySchema), listActivityLogs);
router.get("/:id", validateParams(activityLogIdParamSchema), getActivityLog);

export default router;