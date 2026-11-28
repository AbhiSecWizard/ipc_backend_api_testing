import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import {
  validateBody,
  validateQuery,
} from "../../middleware/validate.middleware.js";

import * as productController from "./product.controller.js";

import {
  createProductSchema,
  updateProductSchema,
  productStatusSchema,
  productListQuerySchema,
} from "./product.validation.js";

const router = Router();

router.use(authMiddleware);

router.post(
  "/",
  validateBody(createProductSchema),
  productController.createProductController
);

router.get(
  "/",
  validateQuery(productListQuerySchema),
  productController.getProductsController
);

router.get(
  "/:id",
  productController.getProductByIdController
);

router.patch(
  "/:id",
  validateBody(updateProductSchema),
  productController.updateProductController
);

router.patch(
  "/:id/status",
  validateBody(productStatusSchema),
  productController.updateProductStatusController
);

router.delete(
  "/:id",
  productController.archiveProductController
);

export default router;
