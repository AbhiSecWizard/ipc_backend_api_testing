import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateQuery } from "../../middleware/validate.middleware.js";

import { FinanceController } from "./finance.controller.js";
import { financeDateQuerySchema } from "../expenses/expense.validation.js";

const router = Router();

router.use(authMiddleware);

router.get(
  "/overview",
  validateQuery(financeDateQuerySchema),
  FinanceController.getOverview
);

router.get(
  "/cash-flow",
  validateQuery(financeDateQuerySchema),
  FinanceController.getCashFlow
);

router.get(
  "/payment-methods",
  validateQuery(financeDateQuerySchema),
  FinanceController.getPaymentMethodSummary
);

export default router;