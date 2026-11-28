
import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery
} from "../../middleware/validate.middleware.js";

import { AppError } from "../../shared/errors/app-error.js";

import * as controller from "./complaint.controller.js";

import {
  createComplaintSchema,
  updateComplaintSchema,
  updateComplaintStatusSchema,
  assignComplaintSchema,
  complaintTimelineSchema,
  complaintIdParamSchema,
  complaintQuerySchema
} from "./complaint.validation.js";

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
        "You do not have permission to manage complaints",
        403,
        "COMPLAINT_FORBIDDEN"
      )
    );

    return;
  }

  next();
};

router.use(authMiddleware);

// List complaints and status statistics.
router.get(
  "/",
  validateQuery(complaintQuerySchema),
  controller.listComplaints
);

// Create complaint.
router.post(
  "/",
  requireManagementRole,
  validateBody(createComplaintSchema),
  controller.createComplaint
);

// Customer complaint history.
router.get(
  "/customer/:customerId/history",
  controller.customerComplaintHistory
);

// Complaint details.
router.get(
  "/:id",
  validateParams(complaintIdParamSchema),
  controller.getComplaint
);

// Update complaint information.
router.patch(
  "/:id",
  requireManagementRole,
  validateParams(complaintIdParamSchema),
  validateBody(updateComplaintSchema),
  controller.updateComplaint
);

// Update complaint status.
router.patch(
  "/:id/status",
  requireManagementRole,
  validateParams(complaintIdParamSchema),
  validateBody(updateComplaintStatusSchema),
  controller.updateComplaintStatus
);

// Assign or unassign employee.
router.patch(
  "/:id/assign",
  requireManagementRole,
  validateParams(complaintIdParamSchema),
  validateBody(assignComplaintSchema),
  controller.assignComplaint
);

// Add timeline entry.
router.post(
  "/:id/timeline",
  requireManagementRole,
  validateParams(complaintIdParamSchema),
  validateBody(complaintTimelineSchema),
  controller.addComplaintTimeline
);

// Archive complaint.
router.delete(
  "/:id",
  requireManagementRole,
  validateParams(complaintIdParamSchema),
  controller.archiveComplaint
);

export default router;
