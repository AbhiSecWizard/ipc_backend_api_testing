import { z } from "zod";

const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid ID"
);

export const createManualPaymentSchema = z.object({
  invoiceId: objectIdSchema,
  amount: z.number().positive(),
  method: z.enum([
    "cash",
    "bank_transfer",
    "upi",
    "cheque"
  ]),
  referenceNumber: z.string().trim().max(150).optional(),
  transactionId: z.string().trim().max(150).optional(),
  notes: z.string().trim().max(2000).optional()
});

export const createRazorpayOrderSchema = z.object({
  invoiceId: objectIdSchema,
  amount: z.number().positive()
});

export const verifyRazorpayPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

export const paymentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  invoiceId: objectIdSchema.optional(),
  customerId: objectIdSchema.optional(),
  status: z.enum([
    "pending",
    "success",
    "failed",
    "refunded"
  ]).optional(),
  method: z.enum([
    "cash",
    "bank_transfer",
    "upi",
    "cheque",
    "razorpay"
  ]).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional()
});