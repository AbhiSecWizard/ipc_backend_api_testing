import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  createPerformance,
  listPerformance,
  getPerformance,
  updatePerformance,
  publishPerformance,
  addEmployeeComments
} from "./performance.controller.js";
import {
  createPerformanceSchema,
  updatePerformanceSchema,
  performanceQuerySchema,
  performanceIdSchema
} from "./performance.validation.js";
import { z } from "zod";

const router = Router();

router.use(authMiddleware);

router.get("/", validateQuery(performanceQuerySchema), listPerformance);
router.post("/", validateBody(createPerformanceSchema), createPerformance);
router.get("/:id", validateParams(performanceIdSchema), getPerformance);
router.patch("/:id", validateParams(performanceIdSchema), validateBody(updatePerformanceSchema), updatePerformance);
router.post("/:id/publish", validateParams(performanceIdSchema), publishPerformance);
router.post(
  "/:id/employee-comments",
  validateParams(performanceIdSchema),
  validateBody(z.object({
    employeeComments: z.string().trim().min(1).max(3000)
  })),
  addEmployeeComments
);

export default router;