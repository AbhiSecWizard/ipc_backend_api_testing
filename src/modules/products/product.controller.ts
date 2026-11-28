
import type { Request, Response, NextFunction } from "express";

import * as productService from "./product.service.js";

export async function createProductController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const product = await productService.createProduct(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await productService.getProducts(req.query as never);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductByIdController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const product = await productService.getProductById(
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProductController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const product = await productService.updateProduct(
      req.params.id,
      req.body,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProductStatusController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const product = await productService.updateProductStatus(
      req.params.id,
      req.body.status,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Product status updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function archiveProductController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const product = await productService.archiveProduct(
      req.params.id,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Product archived successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}
