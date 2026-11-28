import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as productTypeService from "./product-type.service.js";
import { getRequiredParam } from "../../shared/utils/request.js";

export async function createProductTypeController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const productType =
      await productTypeService.createProductType(
        req.body,
        req.user!.id
      );

    res.status(201).json({
      success: true,
      message: "Product type created successfully",
      data: productType,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductTypesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result =
      await productTypeService.getProductTypes(
        req.query as never
      );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductTypeByIdController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const productType =
      await productTypeService.getProductTypeById(
        getRequiredParam(req, "id")
      );

    res.status(200).json({
      success: true,
      data: productType,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProductTypeController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const productType =
      await productTypeService.updateProductType(
        getRequiredParam(req, "id"),
        req.body,
        req.user!.id
      );

    res.status(200).json({
      success: true,
      message: "Product type updated successfully",
      data: productType,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProductTypeStatusController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const productType =
      await productTypeService.updateProductTypeStatus(
        getRequiredParam(req, "id"),
        req.body.status,
        req.user!.id
      );

    res.status(200).json({
      success: true,
      message: "Product type status updated successfully",
      data: productType,
    });
  } catch (error) {
    next(error);
  }
}

export async function archiveProductTypeController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const productType =
      await productTypeService.archiveProductType(
        getRequiredParam(req, "id"),
        req.user!.id
      );

    res.status(200).json({
      success: true,
      message: "Product type archived successfully",
      data: productType,
    });
  } catch (error) {
    next(error);
  }
}
