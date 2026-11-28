
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { User } from "../database/models/user.model.js";
import { AppError } from "../shared/errors/app-error.js";
import { asyncHandler } from "../shared/utils/async-handler.js";

export const authMiddleware: RequestHandler = asyncHandler(
  async (req, _res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      throw new AppError(
        "Access token is required",
        401,
        "ACCESS_TOKEN_MISSING"
      );
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      throw new AppError(
        "Access token is required",
        401,
        "ACCESS_TOKEN_MISSING"
      );
    }

    let decoded: jwt.JwtPayload;

    try {
      const payload = jwt.verify(
        token,
        env.JWT_ACCESS_SECRET
      );

      if (typeof payload === "string") {
        throw new Error("Invalid token payload");
      }

      decoded = payload;
    } catch {
      throw new AppError(
        "Invalid or expired access token",
        401,
        "INVALID_ACCESS_TOKEN"
      );
    }

    if (
      decoded.type !== "access" ||
      typeof decoded.sub !== "string"
    ) {
      throw new AppError(
        "Invalid access token",
        401,
        "INVALID_ACCESS_TOKEN"
      );
    }

    const user = await User.findById(decoded.sub);

    if (!user || user.status !== "active") {
      throw new AppError(
        "User account is unavailable",
        401,
        "USER_UNAVAILABLE"
      );
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  }
);
