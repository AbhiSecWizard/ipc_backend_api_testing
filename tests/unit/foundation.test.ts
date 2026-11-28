import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import express from "express";
import { requestIdMiddleware } from "../../src/middleware/request-id.middleware.js";

let server: Server;
let baseUrl: string;

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.FRONTEND_URL = "http://localhost:3000";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/foundation-test";
  process.env.JWT_ACCESS_SECRET = "test-access-secret-for-foundation-tests";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-for-foundation-tests";
  process.env.COOKIE_SECRET = "test-cookie-secret-for-foundation-tests";
  process.env.LOG_LEVEL = "fatal";

  const [{ errorMiddleware }, { notFoundMiddleware }] = await Promise.all([
    import("../../src/middleware/error.middleware.js"),
    import("../../src/middleware/not-found.middleware.js")
  ]);

  const app = express();
  app.use(requestIdMiddleware);
  app.use(express.json({ limit: "1mb" }));
  app.get("/health", (_req, res) => {
    res.json({
      success: true,
      name: "Pest Control ERP API"
    });
  });
  app.post("/api/v1/auth/login", (_req, res) => {
    res.status(204).end();
  });
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Test server did not bind to a TCP address");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (!server) return;
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

test("health endpoint returns the API identity", async () => {
  const response = await fetch(`${baseUrl}/health`);
  const body = await response.json() as {
    success: boolean;
    name: string;
  };

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.name, "Pest Control ERP API");
});

test("malformed JSON returns a request error with its request ID", async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{"
  });
  const body = await response.json() as {
    success: boolean;
    code: string;
    requestId: string;
  };

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.equal(body.code, "INVALID_JSON");
  assert.ok(body.requestId);
  assert.equal(response.headers.get("x-request-id"), body.requestId);
});

test("unknown routes use the standard not-found response", async () => {
  const response = await fetch(`${baseUrl}/not-a-route`);
  const body = await response.json() as {
    success: boolean;
    code: string;
    requestId: string;
  };

  assert.equal(response.status, 404);
  assert.equal(body.success, false);
  assert.equal(body.code, "ROUTE_NOT_FOUND");
  assert.ok(body.requestId);
});
