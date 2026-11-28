
import { Employee } from "../../database/models/employee.model.js";
import { Department } from "../../database/models/department.model.js";
import { AppError } from "../../shared/errors/app-error.js";

export class HrmsEmployeeService {
  static async list(query: {
    page: number;
    limit: number;
    search?: string;
    department?: string;
    designation?: string;
    status?: string;
    employmentType?: string;
    employeeCategory?: string;
    isTechnician?: string;
  }) {
    const filter: Record<string, unknown> = {
      isDeleted: false,
    };

    if (query.department) {
      filter.department = query.department;
    }

    if (query.designation) {
      filter.designation = query.designation;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.employmentType) {
      filter.employmentType = query.employmentType;
    }

    if (query.employeeCategory) {
      filter["hrms.employeeCategory"] = query.employeeCategory;
    }

    if (query.isTechnician !== undefined) {
      filter.isTechnician = query.isTechnician === "true";
    }

    if (query.search) {
      filter.$or = [
        {
          employeeCode: {
            $regex: query.search,
            $options: "i",
          },
        },
        {
          name: {
            $regex: query.search,
            $options: "i",
          },
        },
        {
          email: {
            $regex: query.search,
            $options: "i",
          },
        },
        {
          mobile: {
            $regex: query.search,
            $options: "i",
          },
        },
        {
          designation: {
            $regex: query.search,
            $options: "i",
          },
        },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .select("-hrms.documents")
        .populate(
          "hrms.reportingManager",
          "employeeCode name designation"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),

      Employee.countDocuments(filter),
    ]);

    return {
      employees,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  static async getById(id: string) {
    const employee = await Employee.findOne({
      _id: id,
      isDeleted: false,
    }).populate(
      "hrms.reportingManager",
      "employeeCode name email designation"
    );

    if (!employee) {
      throw new AppError(
        "Employee not found",
        404,
        "EMPLOYEE_NOT_FOUND"
      );
    }

    return employee;
  }

  static async update(
    id: string,
    data: Record<string, any>,
    userId: string
  ) {
    const employee = await Employee.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!employee) {
      throw new AppError(
        "Employee not found",
        404,
        "EMPLOYEE_NOT_FOUND"
      );
    }

    if (data.department) {
      const department = await Department.findOne({
        name: data.department,
        status: "active",
        isDeleted: false,
      });

      if (!department) {
        throw new AppError(
          "Active department not found",
          404,
          "DEPARTMENT_NOT_FOUND"
        );
      }
    }

    if (data.hrms?.reportingManager) {
      if (String(data.hrms.reportingManager) === String(id)) {
        throw new AppError(
          "An employee cannot be their own reporting manager",
          400,
          "INVALID_REPORTING_MANAGER"
        );
      }

      const manager = await Employee.findOne({
        _id: data.hrms.reportingManager,
        status: "Active",
        isDeleted: false,
      });

      if (!manager) {
        throw new AppError(
          "Reporting manager not found or inactive",
          400,
          "INVALID_REPORTING_MANAGER"
        );
      }
    }

    const { hrms, ...employeeFields } = data;

    Object.assign(employee, employeeFields);

    if (hrms) {
      employee.set("hrms", {
        ...(employee.get("hrms") ?? {}),
        ...hrms,
      });
    }

    employee.updatedBy = userId as never;

    await employee.save();

    return employee;
  }

  static async addDocument(
    id: string,
    data: {
      documentType: string;
      documentName: string;
      documentUrl: string;
    }
  ) {
    const employee = await Employee.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!employee) {
      throw new AppError(
        "Employee not found",
        404,
        "EMPLOYEE_NOT_FOUND"
      );
    }

    const documents = employee.get("hrms.documents") ?? [];

    documents.push({
      ...data,
      uploadedAt: new Date(),
    });

    employee.set("hrms.documents", documents);

    await employee.save();

    return employee.get("hrms.documents");
  }

  static async removeDocument(
    id: string,
    documentIndex: number
  ) {
    const employee = await Employee.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!employee) {
      throw new AppError(
        "Employee not found",
        404,
        "EMPLOYEE_NOT_FOUND"
      );
    }

    const documents = employee.get("hrms.documents") ?? [];

    if (
      documentIndex < 0 ||
      documentIndex >= documents.length
    ) {
      throw new AppError(
        "Employee document not found",
        404,
        "DOCUMENT_NOT_FOUND"
      );
    }

    documents.splice(documentIndex, 1);

    employee.set("hrms.documents", documents);

    await employee.save();

    return documents;
  }

  static async getSummary() {
    const [summary] = await Employee.aggregate([
      {
        $match: {
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: null,
          totalEmployees: { $sum: 1 },
          activeEmployees: {
            $sum: {
              $cond: [
                { $eq: ["$status", "Active"] },
                1,
                0,
              ],
            },
          },
          inactiveEmployees: {
            $sum: {
              $cond: [
                { $eq: ["$status", "Inactive"] },
                1,
                0,
              ],
            },
          },
          technicians: {
            $sum: {
              $cond: [
                { $eq: ["$isTechnician", true] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const departmentCounts = await Employee.aggregate([
      {
        $match: {
          isDeleted: false,
          status: "Active",
        },
      },
      {
        $group: {
          _id: "$department",
          employeeCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          employeeCount: -1,
        },
      },
    ]);

    return {
      ...(summary ?? {
        totalEmployees: 0,
        activeEmployees: 0,
        inactiveEmployees: 0,
        technicians: 0,
      }),
      departmentCounts,
    };
  }
}
