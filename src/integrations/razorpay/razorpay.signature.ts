import {
  createHmac,
  timingSafeEqual
} from "node:crypto";

import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/app-error.js";

function safeCompare(
  expected: string,
  received: string
): boolean {
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");

  if (
    expectedBuffer.length === 0 ||
    expectedBuffer.length !== receivedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    expectedBuffer,
    receivedBuffer
  );
}

export function verifyPaymentSignature(data: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  if (!env.RAZORPAY_KEY_SECRET) {
    throw new AppError(
      "Razorpay secret is not configured",
      503,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }

  const expected = createHmac(
    "sha256",
    env.RAZORPAY_KEY_SECRET
  )
    .update(`${data.orderId}|${data.paymentId}`)
    .digest("hex");

  return safeCompare(expected, data.signature);
}

export function verifyWebhookSignature(
  rawBody: Buffer,
  signature: string
): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new AppError(
      "Razorpay webhook secret is not configured",
      503,
      "RAZORPAY_WEBHOOK_NOT_CONFIGURED"
    );
  }

  const expected = createHmac(
    "sha256",
    env.RAZORPAY_WEBHOOK_SECRET
  )
    .update(rawBody)
    .digest("hex");

  return safeCompare(expected, signature);
}