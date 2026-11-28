import { randomBytes } from "node:crypto";

import { Expense } from "../../database/models/expense.model.js";
import { AppError } from "../../shared/errors/app-error.js";

function generateExpenseNumber(): string {
  return `EXP-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function buildDateFilter(
  fromDate?: string,
  toDate?: string
): Record<string, Date> | undefined {
  if (!fromDate && !toDate) return undefined;

  const filter: Record<string, Date> = {};

  if (fromDate) {
    const start = new Date(fromDate);

    if (Number.isNaN(start.getTime())) {
      throw new AppError("Invalid fromDate", 400);
    }

    start.setHours(0, 0, 0, 0);
    filter.$gte = start;
  }

  if (toDate) {
    const end = new Date(toDate);

    if (Number.isNaN(end.getTime())) {
      throw new AppError("Invalid toDate", 400);
    }

    end.setHours(23, 59, 59, 999);
    filter.$lte = end;
  }

  if (
    filter.$gte &&
    filter.$lte &&
    filter.$gte > filter.$lte
  ) {
    throw new AppError(
      "fromDate cannot be later than toDate",
      400
    );
  }

  return filter;
}

export class ExpenseService {
  static async create(
    data: {
      title: string;
      category: string;
      description?: string;
      amount: number;
      expenseDate: Date;
      paymentMethod?: string;
      paymentReference?: string;
      paidTo?: string;
      receiptUrl?: string;
    },
    userId: string
  ) {
    return Expense.create({
      ...data,
      expenseNumber: generateExpenseNumber(),
      status: "pending",
      createdBy: userId
    });
  }

  static async list(query: {
    page: number;
    limit: number;
    category?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
  }) {
    const filter: Record<string, unknown> = {
      isDeleted: false
    };

    if (query.category) {
      filter.category = query.category;
    }

    if (query.status) {
      filter.status = query.status;
    }

    const dateFilter = buildDateFilter(
      query.fromDate,
      query.toDate
    );

    if (dateFilter) {
      filter.expenseDate = dateFilter;
    }

    if (query.search) {
      filter.$or = [
        { expenseNumber: { $regex: query.search, $options: "i" } },
        { title: { $regex: query.search, $options: "i" } },
        { category: { $regex: query.search, $options: "i" } },
        { paidTo: { $regex: query.search, $options: "i" } }
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [expenses, total] = await Promise.all([
      Expense.find(filter)
        .populate("createdBy", "name email")
        .populate("approvedBy", "name email")
        .populate("paidBy", "name email")
        .sort({ expenseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit),

      Expense.countDocuments(filter)
    ]);

    return {
      expenses,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  static async getById(id: string) {
    const expense = await Expense.findOne({
      _id: id,
      isDeleted: false
    })
      .populate("createdBy", "name email")
      .populate("approvedBy", "name email")
      .populate("paidBy", "name email");

    if (!expense) {
      throw new AppError(
        "Expense not found",
        404,
        "EXPENSE_NOT_FOUND"
      );
    }

    return expense;
  }

  static async update(
    id: string,
    data: Record<string, unknown>,
    userId: string
  ) {
    const expense = await Expense.findOne({
      _id: id,
      isDeleted: false
    });

    if (!expense) {
      throw new AppError(
        "Expense not found",
        404,
        "EXPENSE_NOT_FOUND"
      );
    }

    if (
      expense.status === "paid" ||
      expense.status === "rejected"
    ) {
      throw new AppError(
        "This expense cannot be edited",
        400,
        "EXPENSE_NOT_EDITABLE"
      );
    }

    Object.assign(expense, data);
    expense.updatedBy = userId as never;

    if (expense.status === "approved") {
      expense.status = "pending";
      expense.approvedBy = undefined;
      expense.approvedAt = undefined;
    }

    await expense.save();

    return expense;
  }

  static async approve(id: string, userId: string) {
    const expense = await Expense.findOne({
      _id: id,
      isDeleted: false
    });

    if (!expense) {
      throw new AppError(
        "Expense not found",
        404,
        "EXPENSE_NOT_FOUND"
      );
    }

    if (expense.status !== "pending") {
      throw new AppError(
        "Only pending expenses can be approved",
        400,
        "INVALID_EXPENSE_STATUS"
      );
    }

    expense.status = "approved";
    expense.approvedBy = userId as never;
    expense.approvedAt = new Date();
    expense.updatedBy = userId as never;

    await expense.save();

    return expense;
  }

  static async reject(
    id: string,
    reason: string,
    userId: string
  ) {
    const expense = await Expense.findOne({
      _id: id,
      isDeleted: false
    });

    if (!expense) {
      throw new AppError(
        "Expense not found",
        404,
        "EXPENSE_NOT_FOUND"
      );
    }

    if (expense.status !== "pending") {
      throw new AppError(
        "Only pending expenses can be rejected",
        400,
        "INVALID_EXPENSE_STATUS"
      );
    }

    expense.status = "rejected";
    expense.rejectionReason = reason;
    expense.updatedBy = userId as never;

    await expense.save();

    return expense;
  }

  static async markAsPaid(
    id: string,
    data: {
      paymentMethod: string;
      paymentReference?: string;
    },
    userId: string
  ) {
    const expense = await Expense.findOne({
      _id: id,
      isDeleted: false
    });

    if (!expense) {
      throw new AppError(
        "Expense not found",
        404,
        "EXPENSE_NOT_FOUND"
      );
    }

    if (expense.status !== "approved") {
      throw new AppError(
        "Only approved expenses can be marked as paid",
        400,
        "EXPENSE_NOT_APPROVED"
      );
    }

    expense.status = "paid";
    expense.paymentMethod = data.paymentMethod as never;
    expense.paymentReference = data.paymentReference;
    expense.paidBy = userId as never;
    expense.paidAt = new Date();
    expense.updatedBy = userId as never;

    await expense.save();

    return expense;
  }

  static async remove(id: string, userId: string) {
    const expense = await Expense.findOne({
      _id: id,
      isDeleted: false
    });

    if (!expense) {
      throw new AppError(
        "Expense not found",
        404,
        "EXPENSE_NOT_FOUND"
      );
    }

    if (expense.status === "paid") {
      throw new AppError(
        "Paid expenses cannot be deleted",
        400,
        "PAID_EXPENSE_DELETE_NOT_ALLOWED"
      );
    }

    expense.isDeleted = true;
    expense.deletedAt = new Date();
    expense.deletedBy = userId as never;

    await expense.save();

    return expense;
  }

  static async getSummary(query: {
    fromDate?: string;
    toDate?: string;
  }) {
    const dateFilter = buildDateFilter(
      query.fromDate,
      query.toDate
    );

    const match: Record<string, unknown> = {
      isDeleted: false
    };

    if (dateFilter) {
      match.expenseDate = dateFilter;
    }

    const [result] = await Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: 1 },
          pendingAmount: {
            $sum: {
              $cond: [
                { $eq: ["$status", "pending"] },
                "$amount",
                0
              ]
            }
          },
          approvedAmount: {
            $sum: {
              $cond: [
                { $eq: ["$status", "approved"] },
                "$amount",
                0
              ]
            }
          },
          paidAmount: {
            $sum: {
              $cond: [
                { $eq: ["$status", "paid"] },
                "$amount",
                0
              ]
            }
          },
          rejectedAmount: {
            $sum: {
              $cond: [
                { $eq: ["$status", "rejected"] },
                "$amount",
                0
              ]
            }
          }
        }
      }
    ]);

    return result ?? {
      totalExpenses: 0,
      pendingAmount: 0,
      approvedAmount: 0,
      paidAmount: 0,
      rejectedAmount: 0
    };
  }

  static async getCategorySummary(query: {
    fromDate?: string;
    toDate?: string;
  }) {
    const dateFilter = buildDateFilter(
      query.fromDate,
      query.toDate
    );

    const match: Record<string, unknown> = {
      isDeleted: false,
      status: "paid"
    };

    if (dateFilter) {
      match.expenseDate = dateFilter;
    }

    return Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$category",
          totalAmount: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);
  }
}