import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";
import { validateQuery } from "../../middleware/validate-query.middleware.js";

import { PaymentController } from "./payment.controller.js";

import {
  createManualPaymentSchema,
  createRazorpayOrderSchema,
  verifyRazorpayPaymentSchema,
  paymentQuerySchema
} from "../razorpay/razorpay.validation.js";

const router = Router();

// Razorpay calls this endpoint directly.
// Do not put authMiddleware before this route.
router.post(
  "/razorpay/webhook",
  PaymentController.webhook
);

router.use(authMiddleware);

router.get(
  "/summary",
  PaymentController.getSummary
);

router.get(
  "/",
  validateQuery(paymentQuerySchema),
  PaymentController.list
);

router.post(
  "/manual",
  validateBody(createManualPaymentSchema),
  PaymentController.createManual
);

router.post(
  "/razorpay/order",
  validateBody(createRazorpayOrderSchema),
  PaymentController.createRazorpayOrder
);

router.post(
  "/razorpay/verify",
  validateBody(verifyRazorpayPaymentSchema),
  PaymentController.verifyRazorpayPayment
);

router.get(
  "/:id",
  PaymentController.getById
);

export default router;