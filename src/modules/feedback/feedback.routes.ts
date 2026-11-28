
import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery
} from "../../middleware/validate.middleware.js";

import { AppError } from "../../shared/errors/app-error.js";

import * as controller from "./feedback.controller.js";

import {
  createFeedbackSchema,
  updateFeedbackSchema,
  feedbackIdParamSchema,
  feedbackQuerySchema
} from "./feedback.validation.js";

const router = Router();

const managementRoles = new Set([
  "super_admin",
  "admin",
  "manager"
]);

const requireManagementRole: RequestHandler = (
  req,
  _res,
  next
) => {
  if (
    !req.user ||
    !managementRoles.has(req.user.role)
  ) {
    next(
      new AppError(
        "You do not have permission to manage feedback",
        403,
        "FEEDBACK_FORBIDDEN"
      )
    );

    return;
  }

  next();
};

router.use(authMiddleware);

// Feedback statistics.
router.get(
  "/summary",
  controller.getFeedbackSummary
);

// List and filter feedback.
router.get(
  "/",
  validateQuery(feedbackQuerySchema),
  controller.listFeedback
);

// Create feedback.
router.post(
  "/",
  requireManagementRole,
  validateBody(createFeedbackSchema),
  controller.createFeedback
);

// Feedback details.
router.get(
  "/:id",
  validateParams(feedbackIdParamSchema),
  controller.getFeedback
);

// Update feedback.
router.patch(
  "/:id",
  requireManagementRole,
  validateParams(feedbackIdParamSchema),
  validateBody(updateFeedbackSchema),
  controller.updateFeedback
);

// Archive feedback.
router.delete(
  "/:id",
  requireManagementRole,
  validateParams(feedbackIdParamSchema),
  controller.archiveFeedback
);

export default router;
