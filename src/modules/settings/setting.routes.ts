import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";
import { getSettings, updateSettings } from "./setting.controller.js";
import { updateSettingsSchema } from "./setting.validation.js";
import { requirePermission } from "../../middleware/permission.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getSettings);
router.patch("/", validateBody(updateSettingsSchema), updateSettings);
router.get("/", requirePermission("settings.read"), getSettings);
router.patch("/", requirePermission("settings.manage"), validateBody(updateSettingsSchema), updateSettings);

export default router;