import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";
import { HrmsEmployeeService } from "./hrms-employee.service.js";
import { hrmsEmployeeQuerySchema } from "./hrms-employee.validation.js";

export class HrmsEmployeeController {
  static list = asyncHandler(
    async (req: Request, res: Response) => {
      const result = await HrmsEmployeeService.list(
        getValidatedQuery(req, hrmsEmployeeQuerySchema)
      );

      res.status(200).json({
        success: true,
        data: result.employees,
        pagination: result.pagination
      });
    }
  );

  static getById = asyncHandler(
    async (req: Request, res: Response) => {
      const employee = await HrmsEmployeeService.getById(
        getRequiredParam(req, "id")
      );

      res.status(200).json({
        success: true,
        data: employee
      });
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response) => {
      const employee = await HrmsEmployeeService.update(
        getRequiredParam(req, "id"),
        req.body,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Employee HRMS details updated successfully",
        data: employee
      });
    }
  );

  static addDocument = asyncHandler(
    async (req: Request, res: Response) => {
      const documents = await HrmsEmployeeService.addDocument(
        getRequiredParam(req, "id"),
        req.body
      );

      res.status(201).json({
        success: true,
        message: "Employee document added successfully",
        data: documents
      });
    }
  );

  static removeDocument = asyncHandler(
    async (req: Request, res: Response) => {
      const documents = await HrmsEmployeeService.removeDocument(
        getRequiredParam(req, "id"),
        Number(getRequiredParam(req, "documentIndex"))
      );

      res.status(200).json({
        success: true,
        message: "Employee document removed successfully",
        data: documents
      });
    }
  );

  static getSummary = asyncHandler(
    async (_req: Request, res: Response) => {
      const summary = await HrmsEmployeeService.getSummary();

      res.status(200).json({
        success: true,
        data: summary
      });
    }
  );
}