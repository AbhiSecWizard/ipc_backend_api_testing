
import express from "express";
import type { Request, Response } from "express";
import { pinoHttp } from "pino-http";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { randomUUID } from "node:crypto";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { corsMiddleware } from "./config/cors.js";

import { requestIdMiddleware } from "./middleware/request-id.middleware.js";
import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { generalRateLimiter } from "./middleware/rate-limit.middleware.js";

import apiRoutes from "./routes/index.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());
app.use(compression());
app.use(corsMiddleware);

app.use(requestIdMiddleware);
app.use(
  pinoHttp<Request, Response>({
    logger,
    genReqId: (req) => req.requestId ?? randomUUID(),
    customProps: (req) => ({ requestId: req.requestId }),
    customLogLevel: (_req, res, error) => {
      if (error || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    }
  })
);

app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buffer) => {
      req.rawBody = Buffer.from(buffer);
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    name: "Pest Control ERP API",
    version: "1.0.0"
  });
});

app.get("/", (_req, res) => {
  res.json({
    success: true,
    name: "Pest Control ERP API",
    version: "1.0.0"
  });
});

app.use(env.API_PREFIX, generalRateLimiter);
app.use(env.API_PREFIX, apiRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;