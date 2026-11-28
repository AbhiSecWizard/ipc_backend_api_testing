import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";

import * as purchaseService from "./purchase.service.js";

export const createPurchase = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await purchaseService.createPurchase(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Purchase order created successfully",
      data,
    });
  }
);

export const getPurchases = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await purchaseService.getPurchases(
      req.query as never
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

export const getPurchaseById = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await purchaseService.getPurchaseById(
      req.params.id!
    );

    res.status(200).json({
      success: true,
      data,
    });
  }
);

export const updatePurchase = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await purchaseService.updatePurchase(
      req.params.id!,
      req.body,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Purchase order updated successfully",
      data,
    });
  }
);

export const updatePurchaseStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await purchaseService.updatePurchaseStatus(
      req.params.id!,
      req.body.status,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Purchase status updated successfully",
      data,
    });
  }
);

export const receivePurchase = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await purchaseService.receivePurchase(
      req.params.id!,
      req.body,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Purchase stock received successfully",
      data,
    });
  }
);

export const getPurchaseSummary = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await purchaseService.getPurchaseSummary();

    res.status(200).json({
      success: true,
      data,
    });
  }
);