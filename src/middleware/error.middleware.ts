
import type { ErrorRequestHandler } from "express";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../shared/errors/app-error.js";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  req,
  res,
  _next
) => {
  const requestId = req.requestId;

  let statusCode = 500;
  let message = "Internal server error";
  let code = "INTERNAL_SERVER_ERROR";

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    code = error.code ?? "APPLICATION_ERROR";
  } else if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    statusCode = 400;
    message = "Request body contains invalid JSON";
    code = "INVALID_JSON";
  } else if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    statusCode = 413;
    message = "Request body is too large";
    code = "PAYLOAD_TOO_LARGE";
  }

  const logContext = {
    err: error,
    requestId,
    method: req.method,
    path: req.originalUrl,
    statusCode
  };

  if (statusCode >= 500) {
    logger.error(logContext, "Request failed");
  } else {
    logger.warn(logContext, "Request rejected");
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
    requestId,
    ...(env.NODE_ENV !== "production" && error instanceof Error && {
      stack: error instanceof Error ? error.stack : undefined
    })
  });
};
