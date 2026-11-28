
import { Router } from "express";
import { authRateLimiter } from "../../middleware/rate-limit.middleware.js";
import {
  login,
  logout,
  refresh,
  me
} from "./auth.controller.js";

import { loginSchema } from "./auth.validation.js";

import { validateBody } from "../../middleware/validate.middleware.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { loginRateLimiter } from "../../middleware/rate-limit.middleware.js";

const router = Router();

// User login
router.post(
  "/login",
  loginRateLimiter,
  authRateLimiter,
  validateBody(loginSchema),
  login
);

// Refresh access token
router.post(
  "/refresh",
  refresh
);

// User logout
router.post(
  "/logout",
  authMiddleware,
  logout
);

// Get authenticated user profile
router.get(
  "/me",
  authMiddleware,
  me
);

export default router;
