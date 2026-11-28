import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";

import * as supplierService from "./supplier.service.js";

export const createSupplier = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await supplierService.createSupplier(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      data,
    });
  }
);

export const getSuppliers = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await supplierService.getSuppliers(
      req.query as never
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

export const getSupplierById = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await supplierService.getSupplierById(
      req.params.id!
    );

    res.status(200).json({
      success: true,
      data,
    });
  }
);

export const updateSupplier = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await supplierService.updateSupplier(
      req.params.id!,
      req.body,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      data,
    });
  }
);

export const updateSupplierStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await supplierService.updateSupplierStatus(
      req.params.id!,
      req.body.status,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Supplier status updated successfully",
      data,
    });
  }
);

export const archiveSupplier = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await supplierService.archiveSupplier(
      req.params.id!,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Supplier archived successfully",
      data,
    });
  }
);

export const getSupplierPurchases = asyncHandler(
  async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const result = await supplierService.getSupplierPurchases(
      req.params.id!,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);