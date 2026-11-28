import { Request, Response, NextFunction } from "express";
import { Role } from "../database/models/role.model.js";
import { AppError } from "../shared/errors/app-error.js";

export const requirePermission = (permissionName: string) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError("Authentication required", 401);
      }

      if (req.user.role === "super_admin") {
        return next();
      }

      const role = await Role.findOne({
        slug: req.user.role,
        isActive: true
      }).populate({
        path: "permissions",
        match: { isActive: true },
        select: "name"
      });

      if (!role) {
        throw new AppError("Your role is not configured", 403);
      }

      const permissions = (role.permissions as any[]).map(
        permission => permission.name
      );

      if (!permissions.includes(permissionName)) {
        throw new AppError("You do not have permission to perform this action", 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};