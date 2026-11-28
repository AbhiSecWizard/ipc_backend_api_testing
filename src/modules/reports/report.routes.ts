import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  getOverviewReport,
  getBookingReport,
  getInvoiceReport,
  getCollectionReport,
  getExpenseReport,
  getEmployeeReport,
  exportReport
} from "./report.controller.js";
import { reportQuerySchema } from "./report.validation.js";

const router = Router();

const exportParamsSchema = z.object({
  type: z.enum(["bookings", "invoices", "collections", "expenses", "employees"])
});

router.use(authMiddleware);

router.get("/overview", validateQuery(reportQuerySchema), getOverviewReport);
router.get("/bookings", validateQuery(reportQuerySchema), getBookingReport);
router.get("/invoices", validateQuery(reportQuerySchema), getInvoiceReport);
router.get("/collections", validateQuery(reportQuerySchema), getCollectionReport);
router.get("/expenses", validateQuery(reportQuerySchema), getExpenseReport);
router.get("/employees", getEmployeeReport);
router.get("/export/:type", validateParams(exportParamsSchema), validateQuery(reportQuerySchema), exportReport);

export default router;