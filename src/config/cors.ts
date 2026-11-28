
import cors from "cors";
import { env } from "./env.js";

export const corsMiddleware = cors({
  origin: env.FRONTEND_URL,
  credentials: true,
  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS"
  ],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Request-Id",
    "Idempotency-Key"
  ]
});
