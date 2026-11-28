
import type { Request, RequestHandler } from "express";
import type { ZodType } from "zod";

import { AppError } from "../shared/errors/app-error.js";

export function validateBody(schema: ZodType): RequestHandler {
  return (req: Request, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(
        new AppError(
          "Request body validation failed",
          400,
          "BODY_VALIDATION_ERROR"
        )
      );
      return;
    }

    req.body = result.data;
    next();
  };
}

export function validateQuery(schema: ZodType): RequestHandler {
  return (req: Request, _res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      next(
        new AppError(
          "Query validation failed",
          400,
          "QUERY_VALIDATION_ERROR"
        )
      );
      return;
    }

    req.validatedQuery = result.data;
    Object.defineProperty(req, "query", {
      configurable: true,
      enumerable: true,
      writable: true,
      value: result.data,
    });

    next();
  };
}

export function validateParams(schema: ZodType): RequestHandler {
  return (req: Request, _res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      next(
        new AppError(
          "Route parameter validation failed",
          400,
          "PARAM_VALIDATION_ERROR"
        )
      );
      return;
    }

    Object.defineProperty(req, "params", {
      configurable: true,
      enumerable: true,
      writable: true,
      value: result.data,
    });

    next();
  };
}
