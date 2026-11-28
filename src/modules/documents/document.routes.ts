import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  createDocument,
  listDocuments,
  getDocument,
  verifyDocument,
  deleteDocument,
  getEmployeeDocuments
} from "./document.controller.js";
import {
  createDocumentSchema,
  verifyDocumentSchema,
  documentQuerySchema,
  documentIdSchema
} from "./document.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/", validateQuery(documentQuerySchema), listDocuments);
router.post("/", validateBody(createDocumentSchema), createDocument);
router.get("/employee/:employeeId", validateParams(z.object({
  employeeId: z.string().regex(/^[0-9a-fA-F]{24}$/)
})), getEmployeeDocuments);
router.get("/:id", validateParams(documentIdSchema), getDocument);
router.post("/:id/verify", validateParams(documentIdSchema), validateBody(verifyDocumentSchema), verifyDocument);
router.delete("/:id", validateParams(documentIdSchema), deleteDocument);

export default router;