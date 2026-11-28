import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  createLeave,
  listLeaves,
  getLeave,
  approveLeave,
  rejectLeave,
  cancelLeave,
  leaveSummary
} from "./leave.controller.js";
import {
  createLeaveSchema,
  reviewLeaveSchema,
  leaveQuerySchema,
  leaveIdSchema
} from "./leave.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/summary", leaveSummary);
router.get("/", validateQuery(leaveQuerySchema), listLeaves);
router.post("/", validateBody(createLeaveSchema), createLeave);
router.get("/:id", validateParams(leaveIdSchema), getLeave);
router.post("/:id/approve", validateParams(leaveIdSchema), validateBody(reviewLeaveSchema), approveLeave);
router.post("/:id/reject", validateParams(leaveIdSchema), validateBody(reviewLeaveSchema), rejectLeave);
router.post("/:id/cancel", validateParams(leaveIdSchema), cancelLeave);

export default router;