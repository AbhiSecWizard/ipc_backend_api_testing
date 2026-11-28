
import type {
  Request,
  Response
} from "express";

import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/app-error.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";

import * as authService from "./auth.service.js";

const REFRESH_COOKIE_NAME = "erp_refresh_token";

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/v1/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function setRefreshCookie(
  res: Response,
  token: string
): void {
  res.cookie(
    REFRESH_COOKIE_NAME,
    token,
    refreshCookieOptions
  );
}

function clearRefreshCookie(
  res: Response
): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/v1/auth"
  });
}

export const login = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await authService.login(req.body);

    setRefreshCookie(
      res,
      result.tokens.refreshToken
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
        accessToken: result.tokens.accessToken
      }
    });
  }
);

export const refresh = asyncHandler(
  async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.[
      REFRESH_COOKIE_NAME
    ];

    if (!refreshToken) {
      throw new AppError(
        "Refresh token is required",
        401,
        "REFRESH_TOKEN_MISSING"
      );
    }

    const result = await authService.refresh(
      refreshToken
    );

    setRefreshCookie(
      res,
      result.tokens.refreshToken
    );

    res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data: {
        user: result.user,
        accessToken: result.tokens.accessToken
      }
    });
  }
);

export const logout = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(
        "Authentication required",
        401,
        "UNAUTHENTICATED"
      );
    }

    await authService.logout(req.user.id);

    clearRefreshCookie(res);

    res.status(200).json({
      success: true,
      message: "Logout successful"
    });
  }
);

export const me = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(
        "Authentication required",
        401,
        "UNAUTHENTICATED"
      );
    }

    const user = await authService.getCurrentUser(
      req.user.id
    );

    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  }
);
