import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  createPayroll,
  listPayroll,
  getPayroll,
  updatePayroll,
  approvePayroll,
  markPayrollPaid,
  cancelPayroll,
  payrollSummary
} from "./payroll.controller.js";
import {
  createPayrollSchema,
  updatePayrollSchema,
  payPayrollSchema,
  payrollQuerySchema,
  payrollIdSchema
} from "./payroll.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/summary", payrollSummary);
router.get("/", validateQuery(payrollQuerySchema), listPayroll);
router.post("/", validateBody(createPayrollSchema), createPayroll);
router.get("/:id", validateParams(payrollIdSchema), getPayroll);
router.patch("/:id", validateParams(payrollIdSchema), validateBody(updatePayrollSchema), updatePayroll);
router.post("/:id/approve", validateParams(payrollIdSchema), approvePayroll);
router.post("/:id/pay", validateParams(payrollIdSchema), validateBody(payPayrollSchema), markPayrollPaid);
router.post("/:id/cancel", validateParams(payrollIdSchema), cancelPayroll);

export default router;