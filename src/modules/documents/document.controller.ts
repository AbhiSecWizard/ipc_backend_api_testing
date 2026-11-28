import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { getRequiredParam } from "../../shared/utils/request.js";
import { DocumentService } from "./document.service.js";

export const createDocument = asyncHandler(async (req: Request, res: Response) => {
  const result = await DocumentService.create(req.body, req.user!.id);
  res.status(201).json({ success: true, message: "Employee document added", data: result });
});

export const listDocuments = asyncHandler(async (req: Request, res: Response) => {
  const result = await DocumentService.list(req.query);
  res.json({ success: true, data: result });
});

export const getDocument = asyncHandler(async (req: Request, res: Response) => {
  const result = await DocumentService.getById(getRequiredParam(req, "id"));
  res.json({ success: true, data: result });
});

export const verifyDocument = asyncHandler(async (req: Request, res: Response) => {
  const result = await DocumentService.verify(
    getRequiredParam(req, "id"),
    req.body.decision,
    req.body.remarks,
    req.user!.id
  );

  res.json({ success: true, message: "Document review completed", data: result });
});

export const deleteDocument = asyncHandler(async (req: Request, res: Response) => {
  const result = await DocumentService.delete(getRequiredParam(req, "id"), req.user!.id);
  res.json({ success: true, ...result });
});

export const getEmployeeDocuments = asyncHandler(async (req: Request, res: Response) => {
  const result = await DocumentService.employeeDocuments(getRequiredParam(req, "employeeId"));
  res.json({ success: true, data: result });
});