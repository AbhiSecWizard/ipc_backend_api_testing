import { Invoice } from "../../database/models/invoice.model.js";
import { Payment } from "../../database/models/payment.model.js";
import { Expense } from "../../database/models/expense.model.js";

import { AppError } from "../../shared/errors/app-error.js";

function getDateRange(
  fromDate?: string,
  toDate?: string
) {
  const range: Record<string, Date> = {};

  if (fromDate) {
    const start = new Date(fromDate);

    if (Number.isNaN(start.getTime())) {
      throw new AppError("Invalid fromDate", 400);
    }

    start.setHours(0, 0, 0, 0);
    range.$gte = start;
  }

  if (toDate) {
    const end = new Date(toDate);

    if (Number.isNaN(end.getTime())) {
      throw new AppError("Invalid toDate", 400);
    }

    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }

  if (
    range.$gte &&
    range.$lte &&
    range.$gte > range.$lte
  ) {
    throw new AppError(
      "fromDate cannot be later than toDate",
      400
    );
  }

  return Object.keys(range).length ? range : undefined;
}

export class FinanceService {
  static async getOverview(query: {
    fromDate?: string;
    toDate?: string;
  }) {
    const dateRange = getDateRange(
      query.fromDate,
      query.toDate
    );

    const invoiceFilter: Record<string, unknown> = {
      status: { $nin: ["draft", "cancelled"] }
    };

    const paymentFilter: Record<string, unknown> = {
      status: "success"
    };

    const expenseFilter: Record<string, unknown> = {
      status: "paid",
      isDeleted: false
    };

    if (dateRange) {
      invoiceFilter.invoiceDate = dateRange;
      paymentFilter.paidAt = dateRange;
      expenseFilter.paidAt = dateRange;
    }

    const [
      invoiceResult,
      paymentResult,
      expenseResult,
      outstandingResult
    ] = await Promise.all([
      Invoice.aggregate([
        { $match: invoiceFilter },
        {
          $group: {
            _id: null,
            invoiceCount: { $sum: 1 },
            invoicedAmount: { $sum: "$totalAmount" }
          }
        }
      ]),

      Payment.aggregate([
        { $match: paymentFilter },
        {
          $group: {
            _id: null,
            paymentCount: { $sum: 1 },
            collectedAmount: { $sum: "$amount" }
          }
        }
      ]),

      Expense.aggregate([
        { $match: expenseFilter },
        {
          $group: {
            _id: null,
            expenseCount: { $sum: 1 },
            paidExpenseAmount: { $sum: "$amount" }
          }
        }
      ]),

      Invoice.aggregate([
        {
          $match: {
            status: {
              $in: ["issued", "partially_paid", "overdue"]
            }
          }
        },
        {
          $group: {
            _id: null,
            outstandingAmount: { $sum: "$balanceDue" },
            outstandingInvoiceCount: { $sum: 1 }
          }
        }
      ])
    ]);

    const invoices = invoiceResult[0] ?? {
      invoiceCount: 0,
      invoicedAmount: 0
    };

    const payments = paymentResult[0] ?? {
      paymentCount: 0,
      collectedAmount: 0
    };

    const expenses = expenseResult[0] ?? {
      expenseCount: 0,
      paidExpenseAmount: 0
    };

    const outstanding = outstandingResult[0] ?? {
      outstandingAmount: 0,
      outstandingInvoiceCount: 0
    };

    const collectedAmount = payments.collectedAmount;
    const paidExpenseAmount = expenses.paidExpenseAmount;

    return {
      invoicedAmount: invoices.invoicedAmount,
      invoiceCount: invoices.invoiceCount,

      collectedAmount,
      paymentCount: payments.paymentCount,

      outstandingAmount: outstanding.outstandingAmount,
      outstandingInvoiceCount:
        outstanding.outstandingInvoiceCount,

      paidExpenseAmount,
      expenseCount: expenses.expenseCount,

      netCashFlow: Math.round(
        (collectedAmount - paidExpenseAmount + Number.EPSILON) * 100
      ) / 100
    };
  }

  static async getCashFlow(query: {
    fromDate?: string;
    toDate?: string;
  }) {
    const dateRange = getDateRange(
      query.fromDate,
      query.toDate
    );

    const paymentMatch: Record<string, unknown> = {
      status: "success",
      paidAt: { $ne: null }
    };

    const expenseMatch: Record<string, unknown> = {
      status: "paid",
      isDeleted: false,
      paidAt: { $ne: null }
    };

    if (dateRange) {
      paymentMatch.paidAt = dateRange;
      expenseMatch.paidAt = dateRange;
    }

    const [payments, expenses] = await Promise.all([
      Payment.aggregate([
        { $match: paymentMatch },
        {
          $group: {
            _id: {
              year: { $year: "$paidAt" },
              month: { $month: "$paidAt" },
              day: { $dayOfMonth: "$paidAt" }
            },
            income: { $sum: "$amount" }
          }
        }
      ]),

      Expense.aggregate([
        { $match: expenseMatch },
        {
          $group: {
            _id: {
              year: { $year: "$paidAt" },
              month: { $month: "$paidAt" },
              day: { $dayOfMonth: "$paidAt" }
            },
            expense: { $sum: "$amount" }
          }
        }
      ])
    ]);

    const dailyMap = new Map<
      string,
      { date: string; income: number; expense: number }
    >();

    for (const item of payments) {
      const { year, month, day } = item._id;
      const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      dailyMap.set(key, {
        date: key,
        income: item.income,
        expense: 0
      });
    }

    for (const item of expenses) {
      const { year, month, day } = item._id;
      const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      const existing = dailyMap.get(key) ?? {
        date: key,
        income: 0,
        expense: 0
      };

      existing.expense = item.expense;
      dailyMap.set(key, existing);
    }

    return Array.from(dailyMap.values())
      .map((item) => ({
        ...item,
        net: Math.round(
          (item.income - item.expense + Number.EPSILON) * 100
        ) / 100
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  static async getPaymentMethodSummary(query: {
    fromDate?: string;
    toDate?: string;
  }) {
    const dateRange = getDateRange(
      query.fromDate,
      query.toDate
    );

    const match: Record<string, unknown> = {
      status: "success"
    };

    if (dateRange) {
      match.paidAt = dateRange;
    }

    return Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$method",
          totalAmount: { $sum: "$amount" },
          paymentCount: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);
  }
}