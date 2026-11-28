
import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateQuery,
} from "../../middleware/validate.middleware.js";

import * as productTypeController from "./product-type.controller.js";

import {
  createProductTypeSchema,
  updateProductTypeSchema,
  productTypeStatusSchema,
  productTypeListQuerySchema,
} from "./product-type.validation.js";

const router = Router();

router.use(authMiddleware);

router.post(
  "/",
  validateBody(createProductTypeSchema),
  productTypeController.createProductTypeController
);

router.get(
  "/",
  validateQuery(productTypeListQuerySchema),
  productTypeController.getProductTypesController
);

router.get(
  "/:id",
  productTypeController.getProductTypeByIdController
);

router.patch(
  "/:id",
  validateBody(updateProductTypeSchema),
  productTypeController.updateProductTypeController
);

router.patch(
  "/:id/status",
  validateBody(productTypeStatusSchema),
  productTypeController.updateProductTypeStatusController
);

router.delete(
  "/:id",
  productTypeController.archiveProductTypeController
);

export default router;
