import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import {
  validateBody,
  validateQuery
} from "../../middleware/validate.middleware.js";

import { ExpenseController } from "./expense.controller.js";

import {
  createExpenseSchema,
  updateExpenseSchema,
  rejectExpenseSchema,
  markExpensePaidSchema,
  expenseQuerySchema,
  financeDateQuerySchema
} from "./expense.validation.js";

const router = Router();

router.use(authMiddleware);

router.get(
  "/summary",
  validateQuery(financeDateQuerySchema),
  ExpenseController.getSummary
);

router.get(
  "/category-summary",
  validateQuery(financeDateQuerySchema),
  ExpenseController.getCategorySummary
);

router.get(
  "/",
  validateQuery(expenseQuerySchema),
  ExpenseController.list
);

router.post(
  "/",
  validateBody(createExpenseSchema),
  ExpenseController.create
);

router.get(
  "/:id",
  ExpenseController.getById
);

router.patch(
  "/:id",
  validateBody(updateExpenseSchema),
  ExpenseController.update
);

router.post(
  "/:id/approve",
  ExpenseController.approve
);

router.post(
  "/:id/reject",
  validateBody(rejectExpenseSchema),
  ExpenseController.reject
);

router.post(
  "/:id/pay",
  validateBody(markExpensePaidSchema),
  ExpenseController.markAsPaid
);

router.delete(
  "/:id",
  ExpenseController.remove
);

export default router;