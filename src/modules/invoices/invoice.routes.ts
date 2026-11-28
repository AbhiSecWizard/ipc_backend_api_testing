import { Router, type RequestHandler } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validate.middleware.js";

import { AppError } from "../../shared/errors/app-error.js";

import * as invoiceController from "./invoice.controller.js";

import {
  createInvoiceSchema,
  updateInvoiceSchema,
  invoiceIdSchema,
  invoiceListQuerySchema,
  cancelInvoiceSchema,
  customerInvoiceParamsSchema,
} from "./invoice.validation.js";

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
        "You do not have permission to manage invoices",
        403,
        "INVOICE_ACCESS_DENIED"
      )
    );

    return;
  }

  next();
};

router.use(authMiddleware);

router.get(
  "/summary",
  invoiceController.getInvoiceSummary
);

router.get(
  "/",
  validateQuery(invoiceListQuerySchema),
  invoiceController.getInvoices
);

router.post(
  "/",
  requireManagement,
  validateBody(createInvoiceSchema),
  invoiceController.createInvoice
);

router.get(
  "/customer/:customerId",
  validateParams(customerInvoiceParamsSchema),
  invoiceController.getCustomerInvoices
);

router.post(
  "/:id/issue",
  requireManagement,
  validateParams(invoiceIdSchema),
  invoiceController.issueInvoice
);

router.post(
  "/:id/cancel",
  requireManagement,
  validateParams(invoiceIdSchema),
  validateBody(cancelInvoiceSchema),
  invoiceController.cancelInvoice
);

router.get(
  "/:id",
  validateParams(invoiceIdSchema),
  invoiceController.getInvoiceById
);

router.patch(
  "/:id",
  requireManagement,
  validateParams(invoiceIdSchema),
  validateBody(updateInvoiceSchema),
  invoiceController.updateInvoice
);

export default router;