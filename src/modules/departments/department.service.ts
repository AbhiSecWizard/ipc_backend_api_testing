import { randomBytes } from "node:crypto";

import { Department } from "../../database/models/department.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { AppError } from "../../shared/errors/app-error.js";

function generateDepartmentCode(): string {
  return `DEPT-${Date.now()}-${randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;
}

export class DepartmentService {
  static async create(
    data: {
      name: string;
      description?: string;
      departmentHead?: string;
      parentDepartment?: string;
      status?: "active" | "inactive";
    },
    userId: string
  ) {
    const existing = await Department.findOne({
      name: {
        $regex: `^${data.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i"
      },
      isDeleted: false
    });

    if (existing) {
      throw new AppError(
        "Department already exists",
        409,
        "DEPARTMENT_ALREADY_EXISTS"
      );
    }

    if (data.departmentHead) {
      const head = await Employee.findOne({
        _id: data.departmentHead,
        isDeleted: false,
        status: "Active"
      });

      if (!head) {
        throw new AppError(
          "Department head employee not found or inactive",
          400,
          "INVALID_DEPARTMENT_HEAD"
        );
      }
    }

    if (data.parentDepartment) {
      const parent = await Department.findOne({
        _id: data.parentDepartment,
        isDeleted: false,
        status: "active"
      });

      if (!parent) {
        throw new AppError(
          "Parent department not found or inactive",
          400,
          "INVALID_PARENT_DEPARTMENT"
        );
      }
    }

    return Department.create({
      ...data,
      departmentCode: generateDepartmentCode(),
      createdBy: userId
    });
  }

  static async list(query: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
  }): Promise<{
    departments: unknown[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const filter: Record<string, unknown> = {
      isDeleted: false
    };

    if (query.status) {
      filter.status = query.status;
    }

    if (query.search) {
      filter.$or = [
        {
          name: {
            $regex: query.search,
            $options: "i"
          }
        },
        {
          departmentCode: {
            $regex: query.search,
            $options: "i"
          }
        }
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [departments, total] = await Promise.all([
      Department.find(filter)
        .populate("departmentHead", "employeeCode name email")
        .populate("parentDepartment", "departmentCode name")
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),

      Department.countDocuments(filter)
    ]);

    const departmentIds = departments.map(
      (department) => department._id
    );

    const employeeCounts = await Employee.aggregate([
      {
        $match: {
          department: {
            $in: departments.map((department) => department.name)
          },
          isDeleted: false
        }
      },
      {
        $group: {
          _id: "$department",
          count: { $sum: 1 }
        }
      }
    ]);

    const countMap = new Map(
      employeeCounts.map((item) => [item._id, item.count])
    );

    return {
      departments: departments.map((department) => ({
        ...department,
        employeeCount: countMap.get(department.name) ?? 0
      })),
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  static async getById(id: string) {
    const department = await Department.findOne({
      _id: id,
      isDeleted: false
    })
      .populate("departmentHead", "employeeCode name email mobile")
      .populate("parentDepartment", "departmentCode name");

    if (!department) {
      throw new AppError(
        "Department not found",
        404,
        "DEPARTMENT_NOT_FOUND"
      );
    }

    const employeeCount = await Employee.countDocuments({
      department: department.name,
      isDeleted: false
    });

    return {
      department,
      employeeCount
    };
  }

  static async update(
    id: string,
    data: Record<string, unknown>,
    userId: string
  ) {
    const department = await Department.findOne({
      _id: id,
      isDeleted: false
    });

    if (!department) {
      throw new AppError(
        "Department not found",
        404,
        "DEPARTMENT_NOT_FOUND"
      );
    }

    if (data.name && data.name !== department.name) {
      const duplicate = await Department.findOne({
        _id: { $ne: id },
        name: {
          $regex: `^${String(data.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i"
        },
        isDeleted: false
      });

      if (duplicate) {
        throw new AppError(
          "Department name already exists",
          409,
          "DEPARTMENT_ALREADY_EXISTS"
        );
      }

      const employees = await Employee.countDocuments({
        department: department.name,
        isDeleted: false
      });

      if (employees > 0) {
        throw new AppError(
          "Department name cannot be changed while employees are assigned. Reassign employees first.",
          400,
          "DEPARTMENT_HAS_EMPLOYEES"
        );
      }
    }

    if (data.departmentHead) {
      const head = await Employee.findOne({
        _id: data.departmentHead,
        isDeleted: false,
        status: "Active"
      });

      if (!head) {
        throw new AppError(
          "Department head employee not found or inactive",
          400,
          "INVALID_DEPARTMENT_HEAD"
        );
      }
    }

    if (data.parentDepartment) {
      if (String(data.parentDepartment) === String(id)) {
        throw new AppError(
          "A department cannot be its own parent",
          400,
          "INVALID_PARENT_DEPARTMENT"
        );
      }

      const parent = await Department.findOne({
        _id: data.parentDepartment,
        isDeleted: false,
        status: "active"
      });

      if (!parent) {
        throw new AppError(
          "Parent department not found or inactive",
          400,
          "INVALID_PARENT_DEPARTMENT"
        );
      }
    }

    Object.assign(department, data);
    department.updatedBy = userId as never;

    await department.save();

    return department;
  }

  static async remove(id: string, userId: string) {
    const department = await Department.findOne({
      _id: id,
      isDeleted: false
    });

    if (!department) {
      throw new AppError(
        "Department not found",
        404,
        "DEPARTMENT_NOT_FOUND"
      );
    }

    const [employeeCount, childCount] = await Promise.all([
      Employee.countDocuments({
        department: department.name,
        isDeleted: false
      }),
      Department.countDocuments({
        parentDepartment: department._id,
        isDeleted: false
      })
    ]);

    if (employeeCount > 0) {
      throw new AppError(
        "Cannot delete a department with assigned employees",
        400,
        "DEPARTMENT_HAS_EMPLOYEES"
      );
    }

    if (childCount > 0) {
      throw new AppError(
        "Cannot delete a department with child departments",
        400,
        "DEPARTMENT_HAS_CHILDREN"
      );
    }

    department.isDeleted = true;
    department.deletedAt = new Date();
    department.deletedBy = userId as never;

    await department.save();

    return department;
  }

  static async getEmployees(
    id: string,
    query: {
      page: number;
      limit: number;
    }
  ) {
    const department = await Department.findOne({
      _id: id,
      isDeleted: false
    });

    if (!department) {
      throw new AppError(
        "Department not found",
        404,
        "DEPARTMENT_NOT_FOUND"
      );
    }

    const filter = {
      department: department.name,
      isDeleted: false
    };

    const skip = (query.page - 1) * query.limit;

    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .select("-hrms.documents")
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit),

      Employee.countDocuments(filter)
    ]);

    return {
      employees,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }
}