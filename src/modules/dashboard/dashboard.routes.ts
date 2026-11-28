
import { Router } from "express";

import * as dashboardController from "./dashboard.controller.js";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateQuery } from "../../middleware/validate-query.middleware.js";

import {
  dashboardDateRangeSchema
} from "./dashboard.validation.js";

const router = Router();

router.use(authMiddleware);

router.get(
  "/overview",
  validateQuery(dashboardDateRangeSchema),
  dashboardController.overview
);

router.get(
  "/bookings",
  validateQuery(dashboardDateRangeSchema),
  dashboardController.bookings
);

router.get(
  "/revenue",
  validateQuery(dashboardDateRangeSchema),
  dashboardController.revenue
);

router.get(
  "/services",
  validateQuery(dashboardDateRangeSchema),
  dashboardController.services
);

router.get(
  "/recent-activity",
  dashboardController.recentActivity
);

export default router;
