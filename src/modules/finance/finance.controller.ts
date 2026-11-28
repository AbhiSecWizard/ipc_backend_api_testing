import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import { FinanceService } from "./finance.service.js";

export class FinanceController {
  static getOverview = asyncHandler(
    async (req: Request, res: Response) => {
      const data = await FinanceService.getOverview(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data
      });
    }
  );

  static getCashFlow = asyncHandler(
    async (req: Request, res: Response) => {
      const data = await FinanceService.getCashFlow(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data
      });
    }
  );

  static getPaymentMethodSummary = asyncHandler(
    async (req: Request, res: Response) => {
      const data = await FinanceService.getPaymentMethodSummary(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data
      });
    }
  );
}