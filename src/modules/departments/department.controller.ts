import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import { DepartmentService } from "./department.service.js";

export class DepartmentController {
  static create = asyncHandler(
    async (req: Request, res: Response) => {
      const department = await DepartmentService.create(
        req.body,
        req.user!.id
      );

      res.status(201).json({
        success: true,
        message: "Department created successfully",
        data: department
      });
    }
  );

  static list = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await DepartmentService.list(
        req.query as never
      );

      res.status(200).json({
        success: true,
        data: result.departments,
        pagination: result.pagination
      });
    }
  );

  static getById = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await DepartmentService.getById(
        req.params.id as string
      );

      res.status(200).json({
        success: true,
        data: result
      });
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response) => {
      const department = await DepartmentService.update(
        req.params.id as string,
        req.body,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Department updated successfully",
        data: department
      });
    }
  );

  static remove = asyncHandler(
    async (req: Request, res: Response) => {
      await DepartmentService.remove(
        req.params.id as string,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Department deleted successfully"
      });
    }
  );

  static getEmployees = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await DepartmentService.getEmployees(
        req.params.id as string,
        {
          page: Number(req.query.page ?? 1),
          limit: Number(req.query.limit ?? 20)
        }
      );

      res.status(200).json({
        success: true,
        data: result.employees,
        pagination: result.pagination
      });
    }
  );
}