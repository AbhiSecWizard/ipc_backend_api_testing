import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validate.middleware.js";

import { AppError } from "../../shared/errors/app-error.js";

import * as supplierController from "./supplier.controller.js";

import {
  createSupplierSchema,
  updateSupplierSchema,
  supplierIdSchema,
  supplierListQuerySchema,
  supplierStatusSchema,
} from "./supplier.validation.js";

const router = Router();

const managementRoles = [
  "super_admin",
  "admin",
  "manager",
];

const requireManagement: RequestHandler = (
  req,
  _res,
  next
) => {
  if (!req.user || !managementRoles.includes(req.user.role)) {
    next(
      new AppError(
        "You do not have permission to manage suppliers",
        403,
        "SUPPLIER_ACCESS_DENIED"
      )
    );
    return;
  }

  next();
};

router.use(authMiddleware);

router.get(
  "/",
  validateQuery(supplierListQuerySchema),
  supplierController.getSuppliers
);

router.post(
  "/",
  requireManagement,
  validateBody(createSupplierSchema),
  supplierController.createSupplier
);

router.get(
  "/:id/purchases",
  validateParams(supplierIdSchema),
  supplierController.getSupplierPurchases
);

router.patch(
  "/:id/status",
  requireManagement,
  validateParams(supplierIdSchema),
  validateBody(supplierStatusSchema),
  supplierController.updateSupplierStatus
);

router.get(
  "/:id",
  validateParams(supplierIdSchema),
  supplierController.getSupplierById
);

router.patch(
  "/:id",
  requireManagement,
  validateParams(supplierIdSchema),
  validateBody(updateSupplierSchema),
  supplierController.updateSupplier
);

router.delete(
  "/:id",
  requireManagement,
  validateParams(supplierIdSchema),
  supplierController.archiveSupplier
);

export default router;