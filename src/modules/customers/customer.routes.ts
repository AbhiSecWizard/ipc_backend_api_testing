
import { Router } from "express";

import * as customerController from "./customer.controller.js";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";
import { validateQuery } from "../../middleware/validate-query.middleware.js";

import {
  createCustomerSchema,
  updateCustomerSchema,
  updateCustomerStatusSchema,
  customerListQuerySchema,
  customerBookingQuerySchema
} from "./customer.validation.js";

const router = Router();

router.use(authMiddleware);

router.post(
  "/",
  validateBody(createCustomerSchema),
  customerController.createCustomer
);

router.get(
  "/",
  validateQuery(customerListQuerySchema),
  customerController.listCustomers
);

router.get(
  "/:id/bookings",
  validateQuery(customerBookingQuerySchema),
  customerController.customerBookings
);

router.get(
  "/:id",
  customerController.getCustomer
);

router.patch(
  "/:id",
  validateBody(updateCustomerSchema),
  customerController.updateCustomer
);

router.patch(
  "/:id/status",
  validateBody(updateCustomerStatusSchema),
  customerController.updateCustomerStatus
);

router.delete(
  "/:id",
  customerController.archiveCustomer
);

export default router;
