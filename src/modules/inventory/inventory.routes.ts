import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validate.middleware.js";

import * as inventoryController from "./inventory.controller.js";

import {
  stockMovementSchema,
  stockAdjustmentSchema,
  inventoryListQuerySchema,
  inventoryMovementQuerySchema,
  inventoryProductIdSchema,
  inventoryMovementIdSchema,
} from "./inventory.validation.js";

import { AppError } from "../../shared/errors/app-error.js";

const router = Router();

const managementRoles = [
  "super_admin",
  "admin",
  "manager",
];

const requireInventoryManagement: RequestHandler = (
  req,
  _res,
  next
) => {
  if (!req.user || !managementRoles.includes(req.user.role)) {
    next(
      new AppError(
        "You do not have permission to manage inventory",
        403,
        "INVENTORY_ACCESS_DENIED"
      )
    );

    return;
  }

  next();
};

router.use(authMiddleware);

router.get(
  "/",
  validateQuery(inventoryListQuerySchema),
  inventoryController.getInventoryController
);

router.get(
  "/low-stock",
  inventoryController.getLowStockProductsController
);

router.get(
  "/out-of-stock",
  inventoryController.getOutOfStockProductsController
);

router.get(
  "/movements",
  validateQuery(inventoryMovementQuerySchema),
  inventoryController.getInventoryMovementsController
);

router.get(
  "/movements/:id",
  validateParams(inventoryMovementIdSchema),
  inventoryController.getInventoryMovementByIdController
);

router.post(
  "/stock-in",
  requireInventoryManagement,
  validateBody(stockMovementSchema),
  inventoryController.stockInController
);

router.post(
  "/stock-out",
  requireInventoryManagement,
  validateBody(stockMovementSchema),
  inventoryController.stockOutController
);

router.post(
  "/adjust",
  requireInventoryManagement,
  validateBody(stockAdjustmentSchema),
  inventoryController.adjustStockController
);

router.get(
  "/:productId",
  validateParams(inventoryProductIdSchema),
  inventoryController.getInventoryByProductController
);

export default router;