import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/app-error.js";

interface RazorpayOrderResponse {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  status: string;
  receipt: string;
}

export async function createRazorpayOrder(data: {
  amount: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new AppError(
      "Razorpay credentials are not configured",
      503,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }

  const amountInPaise = Math.round(data.amount * 100);

  if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
    throw new AppError(
      "Invalid Razorpay payment amount",
      400,
      "INVALID_PAYMENT_AMOUNT"
    );
  }

  const credentials = Buffer.from(
    `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`
  ).toString("base64");

  const response = await fetch(
    "https://api.razorpay.com/v1/orders",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt: data.receipt,
        notes: data.notes ?? {}
      })
    }
  );

  const result = await response.json() as
    | RazorpayOrderResponse
    | { error?: { description?: string } };

  if (!response.ok) {
    throw new AppError(
      "Unable to create Razorpay order",
      502,
      "RAZORPAY_ORDER_FAILED"
    );
  }

  return result as RazorpayOrderResponse;
}