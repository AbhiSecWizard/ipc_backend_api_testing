import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams } from "../../middleware/validate.middleware.js";
import {
  createRole,
  listRoles,
  getRole,
  updateRole,
  deleteRole,
  createPermission,
  listPermissions
} from "./role.controller.js";
import {
  createRoleSchema,
  updateRoleSchema,
  createPermissionSchema,
  roleIdSchema
} from "./role.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/", listRoles);
router.post("/", validateBody(createRoleSchema), createRole);
router.get("/permissions", listPermissions);
router.post("/permissions", validateBody(createPermissionSchema), createPermission);
router.get("/:id", validateParams(roleIdSchema), getRole);
router.patch("/:id", validateParams(roleIdSchema), validateBody(updateRoleSchema), updateRole);
router.delete("/:id", validateParams(roleIdSchema), deleteRole);

export default router;