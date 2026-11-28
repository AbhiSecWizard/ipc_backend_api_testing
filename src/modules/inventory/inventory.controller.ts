import type { Request, Response } from "express";

import * as inventoryService from "./inventory.service.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";

export const stockInController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await inventoryService.stockIn(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Stock added successfully",
      data: result,
    });
  }
);

export const stockOutController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await inventoryService.stockOut(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Stock removed successfully",
      data: result,
    });
  }
);

export const adjustStockController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await inventoryService.adjustStock(
      req.body,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Stock adjusted successfully",
      data: result,
    });
  }
);

export const getInventoryController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await inventoryService.getInventory(
      req.query as never
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

export const getInventoryByProductController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await inventoryService.getInventoryByProduct(
      getRequiredParam(req, "productId")
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const getLowStockProductsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await inventoryService.getLowStockProducts();

    res.status(200).json({
      success: true,
      total: data.length,
      data,
    });
  }
);

export const getOutOfStockProductsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await inventoryService.getOutOfStockProducts();

    res.status(200).json({
      success: true,
      total: data.length,
      data,
    });
  }
);

export const getInventoryMovementsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await inventoryService.getInventoryMovements(
      req.query as never
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

export const getInventoryMovementByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await inventoryService.getInventoryMovementById(
      getRequiredParam(req, "id")
    );

    res.status(200).json({
      success: true,
      data,
    });
  }
);