import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import { ExpenseService } from "./expense.service.js";

export class ExpenseController {
  static create = asyncHandler(
    async (req: Request, res: Response) => {
      const expense = await ExpenseService.create(
        req.body,
        req.user!.id
      );

      res.status(201).json({
        success: true,
        message: "Expense created successfully",
        data: expense
      });
    }
  );

  static list = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await ExpenseService.list(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data: result.expenses,
        pagination: result.pagination
      });
    }
  );

  static getById = asyncHandler(
    async (req: Request, res: Response) => {
      const expense = await ExpenseService.getById(
        req.params.id as string
      );

      res.status(200).json({
        success: true,
        data: expense
      });
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response) => {
      const expense = await ExpenseService.update(
        req.params.id as string,
        req.body,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Expense updated successfully",
        data: expense
      });
    }
  );

  static approve = asyncHandler(
    async (req: Request, res: Response) => {
      const expense = await ExpenseService.approve(
        req.params.id as string,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Expense approved successfully",
        data: expense
      });
    }
  );

  static reject = asyncHandler(
    async (req: Request, res: Response) => {
      const expense = await ExpenseService.reject(
        req.params.id as string,
        req.body.reason,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Expense rejected successfully",
        data: expense
      });
    }
  );

  static markAsPaid = asyncHandler(
    async (req: Request, res: Response) => {
      const expense = await ExpenseService.markAsPaid(
        req.params.id as string,
        req.body,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Expense marked as paid",
        data: expense
      });
    }
  );

  static remove = asyncHandler(
    async (req: Request, res: Response) => {
      await ExpenseService.remove(
        req.params.id as string,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Expense deleted successfully"
      });
    }
  );

  static getSummary = asyncHandler(
    async (req: Request, res: Response) => {
      const summary = await ExpenseService.getSummary(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data: summary
      });
    }
  );

  static getCategorySummary = asyncHandler(
    async (req: Request, res: Response) => {
      const summary = await ExpenseService.getCategorySummary(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data: summary
      });
    }
  );
}