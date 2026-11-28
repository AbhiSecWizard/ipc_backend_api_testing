import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import {
  validateBody,
  validateQuery
} from "../../middleware/validate.middleware.js";

import { HrmsEmployeeController } from "./hrms-employee.controller.js";

import {
  hrmsEmployeeQuerySchema,
  updateHrmsEmployeeSchema,
  employeeDocumentSchema
} from "./hrms-employee.validation.js";

const router = Router();

router.use(authMiddleware);

router.get(
  "/summary",
  HrmsEmployeeController.getSummary
);

router.get(
  "/",
  validateQuery(hrmsEmployeeQuerySchema),
  HrmsEmployeeController.list
);

router.get(
  "/:id",
  HrmsEmployeeController.getById
);

router.patch(
  "/:id",
  validateBody(updateHrmsEmployeeSchema),
  HrmsEmployeeController.update
);

router.post(
  "/:id/documents",
  validateBody(employeeDocumentSchema),
  HrmsEmployeeController.addDocument
);

router.delete(
  "/:id/documents/:documentIndex",
  HrmsEmployeeController.removeDocument
);

export default router;