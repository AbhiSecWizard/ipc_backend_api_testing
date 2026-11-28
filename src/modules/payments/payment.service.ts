import {
  randomBytes
} from "node:crypto";

import mongoose from "mongoose";

import { Payment } from "../../database/models/payment.model.js";
import { Invoice } from "../../database/models/invoice.model.js";

import { AppError } from "../../shared/errors/app-error.js";
import { env } from "../../config/env.js";

import {
  createRazorpayOrder
} from "../../integrations/razorpay/razorpay.client.js";

import {
  verifyPaymentSignature
} from "../../integrations/razorpay/razorpay.signature.js";

function generatePaymentNumber(): string {
  return `PAY-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function roundAmount(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function getPayableInvoice(
  invoiceId: string,
  session?: mongoose.ClientSession
) {
  const invoiceQuery = Invoice.findById(invoiceId);

  if (session) {
    invoiceQuery.session(session);
  }

  const invoice = await invoiceQuery;

  if (!invoice) {
    throw new AppError(
      "Invoice not found",
      404,
      "INVOICE_NOT_FOUND"
    );
  }

  if (
    invoice.status === "draft" ||
    invoice.status === "cancelled"
  ) {
    throw new AppError(
      "This invoice cannot receive payments",
      400,
      "INVOICE_NOT_PAYABLE"
    );
  }

  if (invoice.status === "paid" || invoice.balanceDue <= 0) {
    throw new AppError(
      "Invoice is already fully paid",
      400,
      "INVOICE_ALREADY_PAID"
    );
  }

  return invoice;
}

async function finalizePayment(
  paymentId: string,
  details: {
    razorpayPaymentId?: string;
    transactionId?: string;
  } = {}
) {
  const session = await mongoose.startSession();

  try {
    let finalizedPayment: unknown;

    await session.withTransaction(async () => {
      const payment = await Payment.findById(paymentId)
        .session(session);

      if (!payment) {
        throw new AppError(
          "Payment not found",
          404,
          "PAYMENT_NOT_FOUND"
        );
      }

      if (payment.status === "success") {
        finalizedPayment = payment;
        return;
      }

      if (payment.status !== "pending") {
        throw new AppError(
          "Payment is not in a payable state",
          400,
          "PAYMENT_NOT_PENDING"
        );
      }

      const invoice = await getPayableInvoice(
        String(payment.invoice),
        session
      );

      const amount = roundAmount(payment.amount);

      if (amount > roundAmount(invoice.balanceDue)) {
        throw new AppError(
          "Payment amount exceeds invoice balance",
          400,
          "PAYMENT_EXCEEDS_BALANCE"
        );
      }

      invoice.paidAmount = roundAmount(
        invoice.paidAmount + amount
      );

      invoice.balanceDue = roundAmount(
        Math.max(0, invoice.totalAmount - invoice.paidAmount)
      );

      invoice.status =
        invoice.balanceDue === 0
          ? "paid"
          : "partially_paid";

      await invoice.save({ session });

      payment.status = "success";
      payment.paidAt = new Date();

      if (details.razorpayPaymentId) {
        payment.razorpayPaymentId =
          details.razorpayPaymentId;
      }

      if (details.transactionId) {
        payment.transactionId = details.transactionId;
      }

      await payment.save({ session });

      finalizedPayment = payment;
    });

    return finalizedPayment;
  } finally {
    await session.endSession();
  }
}

export class PaymentService {
  static async createManualPayment(
    data: {
      invoiceId: string;
      amount: number;
      method: "cash" | "bank_transfer" | "upi" | "cheque";
      referenceNumber?: string;
      transactionId?: string;
      notes?: string;
    },
    userId: string
  ) {
    const session = await mongoose.startSession();

    try {
      let paymentResult: unknown;

      await session.withTransaction(async () => {
        const invoice = await getPayableInvoice(
          data.invoiceId,
          session
        );

        const amount = roundAmount(data.amount);

        if (amount > invoice.balanceDue) {
          throw new AppError(
            "Payment amount exceeds invoice balance",
            400,
            "PAYMENT_EXCEEDS_BALANCE"
          );
        }

        const [payment] = await Payment.create(
          [
            {
              paymentNumber: generatePaymentNumber(),
              invoice: invoice._id,
              customer: invoice.customer,
              amount,
              currency: "INR",
              method: data.method,
              status: "pending",
              referenceNumber: data.referenceNumber,
              transactionId: data.transactionId,
              notes: data.notes,
              createdBy: userId
            }
          ],
          { session }
        );

        if (!payment) {
          throw new AppError(
            "Payment could not be created",
            500,
            "PAYMENT_CREATE_FAILED"
          );
        }

        const updatedInvoice = await Invoice.findById(
          invoice._id
        ).session(session);

        if (!updatedInvoice) {
          throw new AppError(
            "Invoice not found",
            404,
            "INVOICE_NOT_FOUND"
          );
        }

        updatedInvoice.paidAmount = roundAmount(
          updatedInvoice.paidAmount + amount
        );

        updatedInvoice.balanceDue = roundAmount(
          Math.max(
            0,
            updatedInvoice.totalAmount -
              updatedInvoice.paidAmount
          )
        );

        updatedInvoice.status =
          updatedInvoice.balanceDue === 0
            ? "paid"
            : "partially_paid";

        await updatedInvoice.save({ session });

        payment.status = "success";
        payment.paidAt = new Date();

        await payment.save({ session });

        paymentResult = payment;
      });

      return paymentResult;
    } finally {
      await session.endSession();
    }
  }

  static async createRazorpayOrder(
    data: {
      invoiceId: string;
      amount: number;
    },
    userId: string
  ) {
    const invoice = await getPayableInvoice(data.invoiceId);

    const amount = roundAmount(data.amount);

    if (amount > invoice.balanceDue) {
      throw new AppError(
        "Payment amount exceeds invoice balance",
        400,
        "PAYMENT_EXCEEDS_BALANCE"
      );
    }

    const paymentNumber = generatePaymentNumber();

    const order = await createRazorpayOrder({
      amount,
      receipt: paymentNumber,
      notes: {
        invoiceId: String(invoice._id),
        paymentNumber
      }
    });

    const payment = await Payment.create({
      paymentNumber,
      invoice: invoice._id,
      customer: invoice.customer,
      amount,
      currency: "INR",
      method: "razorpay",
      status: "pending",
      razorpayOrderId: order.id,
      createdBy: userId
    });

    return {
      payment,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency
      },
      keyId: env.RAZORPAY_KEY_ID
    };
  }

  static async verifyRazorpayPayment(data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    const payment = await Payment.findOne({
      razorpayOrderId: data.razorpay_order_id
    });

    if (!payment) {
      throw new AppError(
        "Payment order not found",
        404,
        "PAYMENT_ORDER_NOT_FOUND"
      );
    }

    if (payment.status === "success") {
      return payment;
    }

    const valid = verifyPaymentSignature({
      orderId: data.razorpay_order_id,
      paymentId: data.razorpay_payment_id,
      signature: data.razorpay_signature
    });

    if (!valid) {
      throw new AppError(
        "Invalid Razorpay payment signature",
        400,
        "INVALID_PAYMENT_SIGNATURE"
      );
    }

    return finalizePayment(String(payment._id), {
      razorpayPaymentId: data.razorpay_payment_id,
      transactionId: data.razorpay_payment_id
    });
  }

  static async processWebhookPayment(data: {
    orderId: string;
    paymentId: string;
    status: "success" | "failed";
    failureReason?: string;
  }) {
    const payment = await Payment.findOne({
      razorpayOrderId: data.orderId
    });

    if (!payment) {
      throw new AppError(
        "Payment order not found",
        404,
        "PAYMENT_ORDER_NOT_FOUND"
      );
    }

    if (payment.status === "success") {
      return payment;
    }

    if (data.status === "success") {
      return finalizePayment(String(payment._id), {
        razorpayPaymentId: data.paymentId,
        transactionId: data.paymentId
      });
    }

    payment.status = "failed";
    payment.razorpayPaymentId = data.paymentId;
    payment.failureReason =
      data.failureReason || "Razorpay payment failed";

    await payment.save();

    return payment;
  }

  static async getById(paymentId: string) {
    const payment = await Payment.findById(paymentId)
      .populate("invoice")
      .populate("customer", "customerCode name phone email");

    if (!payment) {
      throw new AppError(
        "Payment not found",
        404,
        "PAYMENT_NOT_FOUND"
      );
    }

    return payment;
  }

  static async list(query: {
    page: number;
    limit: number;
    invoiceId?: string;
    customerId?: string;
    status?: string;
    method?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    const filter: Record<string, unknown> = {};

    if (query.invoiceId) filter.invoice = query.invoiceId;
    if (query.customerId) filter.customer = query.customerId;
    if (query.status) filter.status = query.status;
    if (query.method) filter.method = query.method;

    if (query.fromDate || query.toDate) {
      const createdAt: Record<string, Date> = {};

      if (query.fromDate) {
        createdAt.$gte = new Date(query.fromDate);
      }

      if (query.toDate) {
        const endDate = new Date(query.toDate);
        endDate.setHours(23, 59, 59, 999);
        createdAt.$lte = endDate;
      }

      filter.createdAt = createdAt;
    }

    const skip = (query.page - 1) * query.limit;

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate("invoice", "invoiceNumber totalAmount balanceDue")
        .populate("customer", "customerCode name phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),

      Payment.countDocuments(filter)
    ]);

    return {
      payments,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  static async getSummary() {
    const [summary] = await Payment.aggregate([
      {
        $group: {
          _id: null,
          totalPayments: { $sum: 1 },
          successfulPayments: {
            $sum: {
              $cond: [{ $eq: ["$status", "success"] }, 1, 0]
            }
          },
          totalCollected: {
            $sum: {
              $cond: [
                { $eq: ["$status", "success"] },
                "$amount",
                0
              ]
            }
          },
          pendingAmount: {
            $sum: {
              $cond: [
                { $eq: ["$status", "pending"] },
                "$amount",
                0
              ]
            }
          },
          failedPayments: {
            $sum: {
              $cond: [{ $eq: ["$status", "failed"] }, 1, 0]
            }
          }
        }
      }
    ]);

    return summary ?? {
      totalPayments: 0,
      successfulPayments: 0,
      totalCollected: 0,
      pendingAmount: 0,
      failedPayments: 0
    };
  }
}