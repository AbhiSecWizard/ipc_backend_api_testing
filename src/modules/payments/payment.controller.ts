import type {
  Request,
  Response
} from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import { AppError } from "../../shared/errors/app-error.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";

import { PaymentService } from "./payment.service.js";
import { paymentQuerySchema } from "../razorpay/razorpay.validation.js";
import {
  verifyWebhookSignature
} from "../../integrations/razorpay/razorpay.signature.js";

export class PaymentController {
  static createManual = asyncHandler(
    async (req: Request, res: Response) => {
      const payment = await PaymentService.createManualPayment(
        req.body,
        req.user!.id
      );

      res.status(201).json({
        success: true,
        message: "Payment recorded successfully",
        data: payment
      });
    }
  );

  static createRazorpayOrder = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await PaymentService.createRazorpayOrder(
        req.body,
        req.user!.id
      );

      res.status(201).json({
        success: true,
        message: "Razorpay order created successfully",
        data: result
      });
    }
  );

  static verifyRazorpayPayment = asyncHandler(
    async (req: Request, res: Response) => {
      const payment = await PaymentService.verifyRazorpayPayment(
        req.body
      );

      res.status(200).json({
        success: true,
        message: "Payment verified successfully",
        data: payment
      });
    }
  );

  static webhook = asyncHandler(
    async (req: Request, res: Response) => {
      const signature = req.headers[
        "x-razorpay-signature"
      ];

      if (
        typeof signature !== "string" ||
        !req.rawBody
      ) {
        throw new AppError(
          "Invalid Razorpay webhook request",
          400,
          "INVALID_WEBHOOK_REQUEST"
        );
      }

      const valid = verifyWebhookSignature(
        req.rawBody,
        signature
      );

      if (!valid) {
        throw new AppError(
          "Invalid Razorpay webhook signature",
          400,
          "INVALID_WEBHOOK_SIGNATURE"
        );
      }

      const event = req.body;

      if (
        event.event === "payment.captured" ||
        event.event === "payment.failed"
      ) {
        const entity = event.payload?.payment?.entity;

        if (!entity?.order_id || !entity?.id) {
          throw new AppError(
            "Invalid payment information in webhook",
            400,
            "INVALID_WEBHOOK_PAYMENT"
          );
        }

        await PaymentService.processWebhookPayment({
          orderId: entity.order_id,
          paymentId: entity.id,
          status:
            event.event === "payment.captured"
              ? "success"
              : "failed",
          failureReason: entity.error_description
        });
      }

      res.status(200).json({
        success: true,
        message: "Webhook processed"
      });
    }
  );

  static list = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await PaymentService.list(
        getValidatedQuery(req, paymentQuerySchema)
      );

      res.status(200).json({
        success: true,
        data: result.payments,
        pagination: result.pagination
      });
    }
  );

  static getSummary = asyncHandler(
    async (_req: Request, res: Response) => {
      const summary = await PaymentService.getSummary();

      res.status(200).json({
        success: true,
        data: summary
      });
    }
  );

  static getById = asyncHandler(
    async (req: Request, res: Response) => {
      const payment = await PaymentService.getById(
        getRequiredParam(req, "id")
      );

      res.status(200).json({
        success: true,
        data: payment
      });
    }
  );
}