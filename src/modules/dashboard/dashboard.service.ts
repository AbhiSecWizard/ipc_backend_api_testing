
import mongoose from "mongoose";

import type {
  DateRange,
  DashboardOverview,
  BookingStatistics,
  RevenueStatistics,
  ServiceStatistics,
  RecentActivity
} from "./dashboard.types.js";

import { AppError } from "../../shared/errors/app-error.js";

type MongoRecord = Record<string, unknown>;

function getCollection(name: string) {
  const collection = mongoose.connection.collection(name);

  if (!collection) {
    throw new AppError(
      `Database collection unavailable: ${name}`,
      500,
      "DATABASE_COLLECTION_UNAVAILABLE"
    );
  }

  return collection;
}

function dateMatch(range?: DateRange) {
  if (!range) {
    return {};
  }

  return {
    createdAt: {
      $gte: range.from,
      $lte: range.to
    }
  };
}

function numberValue(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

export async function getOverview(
  range?: DateRange
): Promise<DashboardOverview> {
  const customerCollection = getCollection("customers");
  const bookingCollection = getCollection("bookings");
  const paymentCollection = getCollection("payments");
  const invoiceCollection = getCollection("invoices");
  const technicianCollection = getCollection("technicians");
  const inventoryCollection = getCollection("inventories");

  const bookingMatch = dateMatch(range);

  const paymentMatch = range
    ? {
        paidAt: {
          $gte: range.from,
          $lte: range.to
        }
      }
    : {};

  const [
    customerStats,
    bookingStats,
    paymentStats,
    invoiceStats,
    technicianCount,
    lowStockCount
  ] = await Promise.all([
    customerCollection.aggregate<MongoRecord>([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [
                { $eq: ["$status", "active"] },
                1,
                0
              ]
            }
          }
        }
      }
    ]).toArray(),

    bookingCollection.aggregate<MongoRecord>([
      { $match: bookingMatch },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: {
            $sum: {
              $cond: [
                { $eq: ["$status", "pending"] },
                1,
                0
              ]
            }
          },
          confirmed: {
            $sum: {
              $cond: [
                { $eq: ["$status", "confirmed"] },
                1,
                0
              ]
            }
          },
          inProgress: {
            $sum: {
              $cond: [
                { $eq: ["$status", "in_progress"] },
                1,
                0
              ]
            }
          },
          completed: {
            $sum: {
              $cond: [
                { $eq: ["$status", "completed"] },
                1,
                0
              ]
            }
          },
          cancelled: {
            $sum: {
              $cond: [
                { $eq: ["$status", "cancelled"] },
                1,
                0
              ]
            }
          }
        }
      }
    ]).toArray(),

    paymentCollection.aggregate<MongoRecord>([
      {
        $match: {
          ...paymentMatch,
          status: { $in: ["paid", "captured"] }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" }
        }
      }
    ]).toArray(),

    invoiceCollection.aggregate<MongoRecord>([
      {
        $match: {
          status: { $nin: ["paid", "cancelled"] }
        }
      },
      {
        $group: {
          _id: null,
          outstanding: {
            $sum: {
              $subtract: [
                "$total",
                { $ifNull: ["$paidAmount", 0] }
              ]
            }
          }
        }
      }
    ]).toArray(),

    technicianCollection.countDocuments({
      status: "active"
    }),

    inventoryCollection.countDocuments({
      $expr: {
        $lte: ["$quantity", "$minimumStock"]
      }
    })
  ]);

  const customer = customerStats[0] ?? {};
  const booking = bookingStats[0] ?? {};
  const payment = paymentStats[0] ?? {};
  const invoice = invoiceStats[0] ?? {};

  return {
    customers: {
      total: numberValue(customer.total),
      active: numberValue(customer.active)
    },

    bookings: {
      total: numberValue(booking.total),
      pending: numberValue(booking.pending),
      confirmed: numberValue(booking.confirmed),
      inProgress: numberValue(booking.inProgress),
      completed: numberValue(booking.completed),
      cancelled: numberValue(booking.cancelled)
    },

    revenue: {
      total: numberValue(payment.total),
      outstanding: numberValue(invoice.outstanding)
    },

    technicians: {
      active: technicianCount
    },

    inventory: {
      lowStock: lowStockCount
    }
  };
}

export async function getBookingStatistics(
  range?: DateRange
): Promise<BookingStatistics> {
  const collection = getCollection("bookings");

  const [statusResults, dailyResults] = await Promise.all([
    collection.aggregate<MongoRecord>([
      { $match: dateMatch(range) },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]).toArray(),

    collection.aggregate<MongoRecord>([
      { $match: dateMatch(range) },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Asia/Kolkata"
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]).toArray()
  ]);

  const byStatus: Record<string, number> = {};

  let total = 0;

  for (const item of statusResults) {
    const status = String(item._id);
    const count = numberValue(item.count);

    byStatus[status] = count;
    total += count;
  }

  return {
    total,
    byStatus,
    daily: dailyResults.map((item) => ({
      date: String(item._id),
      count: numberValue(item.count)
    }))
  };
}
