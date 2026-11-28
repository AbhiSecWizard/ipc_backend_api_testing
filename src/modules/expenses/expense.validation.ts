
import { z } from "zod";

const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid ID"
);

const expenseFields = {
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).optional(),
  amount: z.number().positive(),
  expenseDate: z.coerce.date(),
  paymentMethod: z.enum([
    "cash",
    "bank_transfer",
    "upi",
    "cheque",
    "card",
    "other"
  ]).optional(),
  paymentReference: z.string().trim().max(150).optional(),
  paidTo: z.string().trim().max(200).optional(),
  receiptUrl: z.string().trim().max(1000).optional()
};

export const createExpenseSchema = z.object(expenseFields);

export const updateExpenseSchema = z.object({
  title: expenseFields.title.optional(),
  category: expenseFields.category.optional(),
  description: expenseFields.description,
  amount: expenseFields.amount.optional(),
  expenseDate: expenseFields.expenseDate.optional(),
  paymentMethod: expenseFields.paymentMethod,
  paymentReference: expenseFields.paymentReference,
  paidTo: expenseFields.paidTo,
  receiptUrl: expenseFields.receiptUrl
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required"
);

export const rejectExpenseSchema = z.object({
  reason: z.string().trim().min(3).max(1000)
});

export const markExpensePaidSchema = z.object({
  paymentMethod: z.enum([
    "cash",
    "bank_transfer",
    "upi",
    "cheque",
    "card",
    "other"
  ]),
  paymentReference: z.string().trim().max(150).optional()
});

export const expenseQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.string().trim().optional(),
  status: z.enum([
    "pending",
    "approved",
    "rejected",
    "paid"
  ]).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  search: z.string().trim().optional()
});

export const expenseIdSchema = z.object({
  id: objectIdSchema
});

export const financeDateQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional()
});
