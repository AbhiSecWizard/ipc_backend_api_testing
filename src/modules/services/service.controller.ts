
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as serviceService from "./service.service.js";

export async function createServiceController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const service = await serviceService.createService(
      req.body,
      {
        userId: req.user?.id,
      }
    );

    res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: service,
    });
  } catch (error) {
    next(error);
  }
}

export async function getServicesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await serviceService.getServices(
      req.query as never
    );

    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function getServiceByIdController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const service = await serviceService.getServiceById(
      req.params.id as string
    );

    res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateServiceController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const service = await serviceService.updateService(
      req.params.id as string,
      req.body,
      {
        userId: req.user?.id,
      }
    );

    res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: service,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteServiceController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await serviceService.deleteService(
      req.params.id as string
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

// Service Category Controllers

export async function createServiceCategoryController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const category =
      await serviceService.createServiceCategory(req.body);

    res.status(201).json({
      success: true,
      message: "Service category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function getServiceCategoriesController(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const categories =
      await serviceService.getServiceCategories();

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateServiceCategoryController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const category =
      await serviceService.updateServiceCategory(
        req.params.id as string,
        req.body
      );

    res.status(200).json({
      success: true,
      message: "Service category updated successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteServiceCategoryController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result =
      await serviceService.deleteServiceCategory(
        req.params.id as string
      );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
