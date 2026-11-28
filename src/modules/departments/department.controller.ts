import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";
import { DepartmentService } from "./department.service.js";
import { departmentQuerySchema } from "./department.validation.js";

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
        getValidatedQuery(req, departmentQuerySchema)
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
        getRequiredParam(req, "id")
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
        getRequiredParam(req, "id"),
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
        getRequiredParam(req, "id"),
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
        getRequiredParam(req, "id"),
        {
          page: getValidatedQuery(req, departmentQuerySchema).page,
          limit: getValidatedQuery(req, departmentQuerySchema).limit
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