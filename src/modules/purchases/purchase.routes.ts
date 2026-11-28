import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validate.middleware.js";

import { AppError } from "../../shared/errors/app-error.js";

import * as purchaseController from "./purchase.controller.js";

import {
  createPurchaseSchema,
  updatePurchaseSchema,
  purchaseIdSchema,
  purchaseListQuerySchema,
  receivePurchaseSchema,
  purchaseStatusSchema,
} from "./purchase.validation.js";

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
        "You do not have permission to manage purchases",
        403,
        "PURCHASE_ACCESS_DENIED"
      )
    );
    return;
  }

  next();
};

router.use(authMiddleware);

router.get(
  "/summary",
  purchaseController.getPurchaseSummary
);

router.get(
  "/",
  validateQuery(purchaseListQuerySchema),
  purchaseController.getPurchases
);

router.post(
  "/",
  requireManagement,
  validateBody(createPurchaseSchema),
  purchaseController.createPurchase
);

router.post(
  "/:id/receive",
  requireManagement,
  validateParams(purchaseIdSchema),
  validateBody(receivePurchaseSchema),
  purchaseController.receivePurchase
);

router.patch(
  "/:id/status",
  requireManagement,
  validateParams(purchaseIdSchema),
  validateBody(purchaseStatusSchema),
  purchaseController.updatePurchaseStatus
);

router.get(
  "/:id",
  validateParams(purchaseIdSchema),
  purchaseController.getPurchaseById
);

router.patch(
  "/:id",
  requireManagement,
  validateParams(purchaseIdSchema),
  validateBody(updatePurchaseSchema),
  purchaseController.updatePurchase
);

export default router;