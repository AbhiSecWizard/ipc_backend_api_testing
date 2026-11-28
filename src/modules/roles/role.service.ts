import { Types } from "mongoose";
import { Role } from "../../database/models/role.model.js";
import { Permission } from "../../database/models/permission.model.js";
import { AppError } from "../../shared/errors/app-error.js";

function parsePermissionIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    throw new AppError("Permissions must be an array", 400);
  }

  const ids = value.map((id: unknown) => {
    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid permission ID", 400);
    }

    return id;
  });

  return [...new Set(ids)];
}

export class RoleService {
  static async create(data: any, userId: string) {
    const existing = await Role.findOne({
      $or: [{ name: data.name }, { slug: data.slug }]
    });

    if (existing) {
      throw new AppError("Role name or slug already exists", 409);
    }

    const permissionIds = parsePermissionIds(data.permissions ?? []);

    if (permissionIds.length) {
      const count = await Permission.countDocuments({
        _id: { $in: permissionIds },
        isActive: true
      });

      if (count !== permissionIds.length) {
        throw new AppError("One or more permissions are invalid or inactive", 400);
      }
    }

    return Role.create({
      name: data.name,
      slug: data.slug,
      description: data.description,
      permissions: permissionIds,
      createdBy: new Types.ObjectId(userId)
    });
  }

  static async list() {
    return Role.find()
      .populate("permissions", "name module action description isActive")
      .sort({ name: 1 });
  }

  static async getById(id: string) {
    const role = await Role.findById(id)
      .populate("permissions", "name module action description isActive");

    if (!role) throw new AppError("Role not found", 404);
    return role;
  }

  static async update(id: string, data: any, userId: string) {
    const role = await Role.findById(id);

    if (!role) throw new AppError("Role not found", 404);
    if (role.isSystem && data.isActive === false) {
      throw new AppError("System roles cannot be deactivated", 400);
    }

    if (data.permissions) {
      const permissionIds = parsePermissionIds(data.permissions);

      const count = await Permission.countDocuments({
        _id: { $in: permissionIds },
        isActive: true
      });

      if (count !== permissionIds.length) {
        throw new AppError("One or more permissions are invalid or inactive", 400);
      }

      role.permissions = permissionIds.map((id) => new Types.ObjectId(id));
    }

    if (data.name !== undefined) role.name = data.name;
    if (data.description !== undefined) role.description = data.description;
    if (data.isActive !== undefined) role.isActive = data.isActive;

    role.updatedBy = new Types.ObjectId(userId);

    await role.save();
    return this.getById(id);
  }

  static async createPermission(data: any) {
    const module = data.module.toLowerCase();
    const action = data.action.toLowerCase();
    const name = `${module}.${action}`;

    const existing = await Permission.findOne({ name });

    if (existing) {
      throw new AppError("Permission already exists", 409);
    }

    return Permission.create({
      name,
      module,
      action,
      description: data.description
    });
  }

  static async listPermissions() {
    return Permission.find().sort({ module: 1, action: 1 });
  }

  static async deleteRole(id: string) {
    const role = await Role.findById(id);

    if (!role) throw new AppError("Role not found", 404);
    if (role.isSystem) {
      throw new AppError("System roles cannot be deleted", 400);
    }

    await role.deleteOne();

    return { message: "Role deleted successfully" };
  }
}