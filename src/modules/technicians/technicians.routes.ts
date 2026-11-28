import { Router, type RequestHandler } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import { AppError } from "../../shared/errors/app-error.js";
import * as controller from "./technicians.controller.js";
import {
  assignBookingSchema,
  createTechnicianSchema,
  technicianIdParamSchema,
  technicianListQuerySchema,
  updateTechnicianAvailabilitySchema,
  updateTechnicianSchema
} from "./technicians.validation.js";

const router = Router();

const managementRoles = new Set(["super_admin", "admin", "manager"]);
const requireManagementRole: RequestHandler = (req, _res, next) => {
  if (!req.user || !managementRoles.has(req.user.role)) {
    next(new AppError("You do not have permission to manage technicians", 403, "TECHNICIAN_FORBIDDEN"));
    return;
  }
  next();
};

router.use(authMiddleware);

router.get("/", validateQuery(technicianListQuerySchema), controller.listTechniciansController);
router.post("/", requireManagementRole, validateBody(createTechnicianSchema), controller.createTechnicianController);

router.get("/:id/stats", validateParams(technicianIdParamSchema), controller.getTechnicianStatsController);
router.post("/:id/assign-booking", requireManagementRole, validateParams(technicianIdParamSchema), validateBody(assignBookingSchema), controller.assignBookingController);
router.patch("/:id/availability", requireManagementRole, validateParams(technicianIdParamSchema), validateBody(updateTechnicianAvailabilitySchema), controller.updateTechnicianAvailabilityController);
router.get("/:id", validateParams(technicianIdParamSchema), controller.getTechnicianController);
router.patch("/:id", requireManagementRole, validateParams(technicianIdParamSchema), validateBody(updateTechnicianSchema), controller.updateTechnicianController);
router.delete("/:id", requireManagementRole, validateParams(technicianIdParamSchema), controller.deleteTechnicianController);

export default router;
