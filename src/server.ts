import app from "./app.js";
import type { Server } from "node:http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import {
  connectDatabase,
  disconnectDatabase
} from "./config/database.js";

import { startSchedulers, stopSchedulers } from "./jobs/schedulers/index.js";

async function listen(): Promise<Server> {
  const server = app.listen(env.PORT);

  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  return server;
}

async function startServer(): Promise<void> {
  await connectDatabase();

  const server = await listen();
  logger.info(
    { port: env.PORT, apiPrefix: env.API_PREFIX },
    "Server listening"
  );
  startSchedulers();

  let isShuttingDown = false;

  const shutdown = async (signal: string): Promise<void> => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    logger.info({ signal }, "Shutdown requested");
    stopSchedulers();

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    } catch (error) {
      logger.error({ err: error }, "Server shutdown failed");
      process.exitCode = 1;
    }

    try {
      await disconnectDatabase();
    } catch (error) {
      logger.error({ err: error }, "Database shutdown failed");
      process.exitCode = 1;
    }
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
}

startServer().catch((error: unknown) => {
  logger.fatal({ err: error }, "Failed to start server");
  process.exitCode = 1;
});