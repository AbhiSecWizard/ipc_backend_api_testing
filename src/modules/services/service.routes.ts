import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";


import * as controller from "./service.controller.js";

import {
  createServiceSchema,
  updateServiceSchema,
  createServiceCategorySchema,
  updateServiceCategorySchema,
} from "./service.validation.js";

const router = Router();

router.use(authMiddleware);

// Service categories
router.post(
  "/categories",
  validateBody(createServiceCategorySchema),
  controller.createServiceCategoryController
);

router.get(
  "/categories",
  controller.getServiceCategoriesController
);

router.patch(
  "/categories/:id",
  validateBody(updateServiceCategorySchema),
  controller.updateServiceCategoryController
);

router.delete(
  "/categories/:id",
  controller.deleteServiceCategoryController
);

// Services
router.post(
  "/",
  validateBody(createServiceSchema),
  controller.createServiceController
);

router.get(
  "/",
  controller.getServicesController
);

router.get(
  "/:id",
  controller.getServiceByIdController
);

router.patch(
  "/:id",
  validateBody(updateServiceSchema),
  controller.updateServiceController
);

router.delete(
  "/:id",
  controller.deleteServiceController
);

export default router;