import { Booking } from "../../database/models/booking.model.js";
import { Customer } from "../../database/models/customer.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { Invoice } from "../../database/models/invoice.model.js";
import { Payment } from "../../database/models/payment.model.js";
import { Expense } from "../../database/models/expense.model.js";
import { AppError } from "../../shared/errors/app-error.js";

const getDateFilter = (from?: Date, to?: Date) => {
  const filter: Record<string, Date> = {};

  if (from) {
    const start = new Date(from);
    start.setHours(0, 0, 0, 0);
    filter.$gte = start;
  }

  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    filter.$lte = end;
  }

  return Object.keys(filter).length ? filter : undefined;
};

const csvEscape = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

export class ReportService {
  static async overview(from?: Date, to?: Date) {
    const dateFilter = getDateFilter(from, to);

    const bookingFilter: Record<string, any> = { isDeleted: false };
    const invoiceFilter: Record<string, any> = {};
    const paymentFilter: Record<string, any> = { status: "success" };
    const expenseFilter: Record<string, any> = { isDeleted: false, status: "paid" };

    if (dateFilter) {
      bookingFilter.createdAt = dateFilter;
      invoiceFilter.invoiceDate = dateFilter;
      paymentFilter.paidAt = dateFilter;
      expenseFilter.paidAt = dateFilter;
    }

    const [
      bookingCounts,
      invoiceTotals,
      paymentTotals,
      expenseTotals,
      customerCount,
      employeeCount
    ] = await Promise.all([
      Booking.aggregate([
        { $match: bookingFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),
      Invoice.aggregate([
        { $match: invoiceFilter },
        {
          $group: {
            _id: null,
            invoiceCount: { $sum: 1 },
            invoiceValue: { $sum: "$totalAmount" },
            outstanding: { $sum: "$balanceDue" }
          }
        }
      ]),
      Payment.aggregate([
        { $match: paymentFilter },
        {
          $group: {
            _id: null,
            collection: { $sum: "$amount" },
            paymentCount: { $sum: 1 }
          }
        }
      ]),
      Expense.aggregate([
        { $match: expenseFilter },
        {
          $group: {
            _id: null,
            expenseAmount: { $sum: "$amount" },
            expenseCount: { $sum: 1 }
          }
        }
      ]),
      Customer.countDocuments({ status: "active" }),
      Employee.countDocuments({ isDeleted: false, status: "Active" })
    ]);

    const bookings: Record<string, number> = {};

    for (const item of bookingCounts) {
      bookings[item._id] = item.count;
    }

    return {
      bookings,
      invoices: invoiceTotals[0] ?? {
        invoiceCount: 0,
        invoiceValue: 0,
        outstanding: 0
      },
      collections: paymentTotals[0] ?? {
        collection: 0,
        paymentCount: 0
      },
      expenses: expenseTotals[0] ?? {
        expenseAmount: 0,
        expenseCount: 0
      },
      customers: { active: customerCount },
      employees: { active: employeeCount }
    };
  }

  static async bookings(from?: Date, to?: Date) {
    const match: Record<string, any> = { isDeleted: false };
    const dateFilter = getDateFilter(from, to);

    if (dateFilter) match.createdAt = dateFilter;

    const [statusSummary, dailySummary] = await Promise.all([
      Booking.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amount: { $sum: "$finalAmount" }
          }
        },
        { $sort: { count: -1 } }
      ]),
      Booking.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
            },
            bookings: { $sum: 1 },
            revenueValue: { $sum: "$finalAmount" }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    return { statusSummary, dailySummary };
  }

  static async invoices(from?: Date, to?: Date) {
    const match: Record<string, any> = {};
    const dateFilter = getDateFilter(from, to);

    if (dateFilter) match.invoiceDate = dateFilter;

    const [statusSummary, totals] = await Promise.all([
      Invoice.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmount: { $sum: "$totalAmount" },
            paidAmount: { $sum: "$paidAmount" },
            balanceDue: { $sum: "$balanceDue" }
          }
        }
      ]),
      Invoice.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            invoiceCount: { $sum: 1 },
            totalAmount: { $sum: "$totalAmount" },
            paidAmount: { $sum: "$paidAmount" },
            balanceDue: { $sum: "$balanceDue" }
          }
        }
      ])
    ]);

    return {
      statusSummary,
      totals: totals[0] ?? {
        invoiceCount: 0,
        totalAmount: 0,
        paidAmount: 0,
        balanceDue: 0
      }
    };
  }

  static async collections(from?: Date, to?: Date) {
    const match: Record<string, any> = { status: "success" };
    const dateFilter = getDateFilter(from, to);

    if (dateFilter) match.paidAt = dateFilter;

    return Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$method",
          transactionCount: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);
  }

  static async expenses(from?: Date, to?: Date) {
    const match: Record<string, any> = {
      isDeleted: false,
      status: "paid"
    };

    const dateFilter = getDateFilter(from, to);
    if (dateFilter) match.paidAt = dateFilter;

    return Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$category",
          expenseCount: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);
  }

  static async employees() {
    const [statusSummary, departmentSummary, technicianCount] = await Promise.all([
      Employee.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),
      Employee.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: "$department",
            employeeCount: { $sum: 1 }
          }
        },
        { $sort: { employeeCount: -1 } }
      ]),
      Employee.countDocuments({
        isDeleted: false,
        isTechnician: true
      })
    ]);

    return {
      statusSummary,
      departmentSummary,
      technicianCount
    };
  }

  static toCsv(rows: Record<string, unknown>[]) {
    const firstRow = rows[0];
    if (!firstRow) return "";

    const headers = Object.keys(firstRow);

    return [
      headers.map(csvEscape).join(","),
      ...rows.map(row =>
        headers.map(header => csvEscape(row[header])).join(",")
      )
    ].join("\n");
  }

  static async exportReport(
    type: string,
    from?: Date,
    to?: Date
  ): Promise<Record<string, unknown>[]> {
    let result: any;

    switch (type) {
      case "bookings":
        result = await this.bookings(from, to);
        return result.statusSummary;

      case "invoices":
        result = await this.invoices(from, to);
        return result.statusSummary;

      case "collections":
        result = await this.collections(from, to);
        return result;

      case "expenses":
        result = await this.expenses(from, to);
        return result;

      case "employees":
        result = await this.employees();
        return result.departmentSummary;

      default:
        throw new AppError("Unsupported report type", 400);
    }
  }
}