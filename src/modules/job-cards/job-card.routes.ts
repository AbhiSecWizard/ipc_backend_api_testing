
import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery
} from "../../middleware/validate.middleware.js";

import { AppError } from "../../shared/errors/app-error.js";

import * as controller from "./job-card.controller.js";

import {
  createJobCardSchema,
  updateJobCardSchema,
  updateJobCardStatusSchema,
  assignJobTechnicianSchema,
  addJobProgressSchema,
  jobCardIdParamSchema,
  jobCardListQuerySchema
} from "./job-card.validation.js";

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
  if (!req.user || !managementRoles.has(req.user.role)) {
    next(
      new AppError(
        "You do not have permission to manage job cards",
        403,
        "JOB_CARD_FORBIDDEN"
      )
    );

    return;
  }

  next();
};

router.use(authMiddleware);

// List job cards.
router.get(
  "/",
  validateQuery(jobCardListQuerySchema),
  controller.listJobCardsController
);

// Generate job card from booking.
router.post(
  "/",
  requireManagementRole,
  validateBody(createJobCardSchema),
  controller.createJobCardController
);

// Get job card details.
router.get(
  "/:id",
  validateParams(jobCardIdParamSchema),
  controller.getJobCardController
);

// Update job card information.
router.patch(
  "/:id",
  requireManagementRole,
  validateParams(jobCardIdParamSchema),
  validateBody(updateJobCardSchema),
  controller.updateJobCardController
);

// Assign or reassign technician.
router.patch(
  "/:id/assign-technician",
  requireManagementRole,
  validateParams(jobCardIdParamSchema),
  validateBody(assignJobTechnicianSchema),
  controller.assignJobTechnicianController
);

// Update job status.
router.patch(
  "/:id/status",
  requireManagementRole,
  validateParams(jobCardIdParamSchema),
  validateBody(updateJobCardStatusSchema),
  controller.updateJobCardStatusController
);

// Add work progress note.
router.post(
  "/:id/progress",
  requireManagementRole,
  validateParams(jobCardIdParamSchema),
  validateBody(addJobProgressSchema),
  controller.addJobProgressController
);

// Soft delete.
router.delete(
  "/:id",
  requireManagementRole,
  validateParams(jobCardIdParamSchema),
  controller.deleteJobCardController
);

export default router;
