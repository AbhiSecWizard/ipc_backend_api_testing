import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import {
  validateBody,
  validateQuery
} from "../../middleware/validate.middleware.js";

import { DepartmentController } from "./department.controller.js";

import {
  createDepartmentSchema,
  updateDepartmentSchema,
  departmentQuerySchema
} from "./department.validation.js";

const router = Router();

router.use(authMiddleware);

router.get(
  "/",
  validateQuery(departmentQuerySchema),
  DepartmentController.list
);

router.post(
  "/",
  validateBody(createDepartmentSchema),
  DepartmentController.create
);

router.get(
  "/:id/employees",
  DepartmentController.getEmployees
);

router.get(
  "/:id",
  DepartmentController.getById
);

router.patch(
  "/:id",
  validateBody(updateDepartmentSchema),
  DepartmentController.update
);

router.delete(
  "/:id",
  DepartmentController.remove
);

export default router;