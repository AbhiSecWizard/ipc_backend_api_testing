import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { RoleService } from "./role.service.js";

export const createRole = asyncHandler(async (req: Request, res: Response) => {
  const result = await RoleService.create(req.body, req.user!.id);
  res.status(201).json({ success: true, message: "Role created", data: result });
});

export const listRoles = asyncHandler(async (_req: Request, res: Response) => {
  const result = await RoleService.list();
  res.json({ success: true, data: result });
});

export const getRole = asyncHandler(async (req: Request, res: Response) => {
  const result = await RoleService.getById(req.params.id);
  res.json({ success: true, data: result });
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  const result = await RoleService.update(req.params.id, req.body, req.user!.id);
  res.json({ success: true, message: "Role updated", data: result });
});

export const deleteRole = asyncHandler(async (req: Request, res: Response) => {
  const result = await RoleService.deleteRole(req.params.id);
  res.json({ success: true, ...result });
});

export const createPermission = asyncHandler(async (req: Request, res: Response) => {
  const result = await RoleService.createPermission(req.body);
  res.status(201).json({ success: true, message: "Permission created", data: result });
});

export const listPermissions = asyncHandler(async (_req: Request, res: Response) => {
  const result = await RoleService.listPermissions();
  res.json({ success: true, data: result });
});