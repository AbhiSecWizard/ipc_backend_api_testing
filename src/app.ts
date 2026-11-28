import express from "express";
import type { Request, Response } from "express";

import * as helmetModule from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { randomUUID } from "node:crypto";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { corsMiddleware } from "./config/cors.js";

import { requestIdMiddleware } from "./middleware/request-id.middleware.js";
import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { generalRateLimiter } from "./middleware/rate-limit.middleware.js";

import apiRoutes from "./routes/index.js";
const helmet = (helmetModule as any).default ?? helmetModule;
const app = express();

/* =====================================================
   SECURITY & PERFORMANCE
===================================================== */

app.disable("x-powered-by");

app.use(helmet());
app.use(compression());

/* =====================================================
   CORS & REQUEST TRACKING
===================================================== */

app.use(corsMiddleware);
app.use(requestIdMiddleware);

/* =====================================================
   HTTP REQUEST LOGGER
===================================================== */

app.use(
  pinoHttp<Request, Response>({
    logger,

    genReqId: (req) => req.requestId ?? randomUUID(),

    customProps: (req) => ({
      requestId: req.requestId,
    }),

    customLogLevel: (_req, res, error) => {
      if (error || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";

      return "info";
    },
  })
);

/* =====================================================
   BODY PARSERS
===================================================== */

app.use(
  express.json({
    limit: "1mb",

    verify: (req, _res, buffer) => {
      req.rawBody = Buffer.from(buffer);
    },
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

app.use(cookieParser());

/* =====================================================
   HEALTH CHECK
===================================================== */

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    name: "Pest Control ERP API",
    version: "1.0.0",
  });
});

/* =====================================================
   ROOT ROUTE
===================================================== */

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    name: "Pest Control ERP API",
    version: "1.0.0",
  });
});

/* =====================================================
   API ROUTES
===================================================== */

app.use(env.API_PREFIX, generalRateLimiter);
app.use(env.API_PREFIX, apiRoutes);

/* =====================================================
   ERROR HANDLING
===================================================== */

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;