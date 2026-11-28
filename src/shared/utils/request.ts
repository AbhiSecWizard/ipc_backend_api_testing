import type { Request } from "express";
import type { ZodType } from "zod";

import { AppError } from "../errors/app-error.js";

export function getValidatedQuery<T>(
  req: Pick<Request, "query" | "validatedQuery">,
  schema: ZodType<T>
): T {
  const result = schema.safeParse(req.validatedQuery ?? req.query);

  if (!result.success) {
    throw new AppError(
      "Query validation failed",
      400,
      "QUERY_VALIDATION_ERROR"
    );
  }

  return result.data;
}

export function getRequiredParam(
  req: Pick<Request, "params">,
  name: string
): string {
  const value = req.params[name];

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new AppError(
      "A required route parameter is missing or invalid",
      400,
      "INVALID_ROUTE_PARAM"
    );
  }

  return value;
}
