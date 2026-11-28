
import { Types, type FilterQuery } from "mongoose";

import {
  ActivityLog,
  type IActivityLog,
} from "../../database/models/activity-log.model.js";

import { AppError } from "../../shared/errors/app-error.js";

// Create Activity Log Input
interface CreateActivityLogInput {
  userId?: string;
  action: string;
  module: string;
  description: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

// Activity Log Query
interface ActivityLogQuery {
  userId?: string;
  module?: string;
  action?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

// Activity Log Service
export class ActivityLogService {
  // Create Activity Log
  static async create(data: CreateActivityLogInput) {
    if (data.userId && !Types.ObjectId.isValid(data.userId)) {
      throw new AppError("Invalid user ID", 400);
    }

    if (data.entityId && !Types.ObjectId.isValid(data.entityId)) {
      throw new AppError("Invalid entity ID", 400);
    }

    return ActivityLog.create({
      user: data.userId
        ? new Types.ObjectId(data.userId)
        : undefined,

      action: data.action,
      module: data.module,
      description: data.description,

      entityType: data.entityType,

      entityId: data.entityId
        ? new Types.ObjectId(data.entityId)
        : undefined,

      metadata: data.metadata ?? {},
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    });
  }

  // Get Activity Logs with Filters and Pagination
  static async list(query: ActivityLogQuery) {
    const filter: FilterQuery<IActivityLog> = {};

    if (query.userId) {
      if (!Types.ObjectId.isValid(query.userId)) {
        throw new AppError("Invalid user ID", 400);
      }

      filter.user = new Types.ObjectId(query.userId);
    }

    if (query.module) {
      filter.module = query.module;
    }

    if (query.action) {
      filter.action = query.action;
    }

    if (query.from || query.to) {
      const dateFilter: {
        $gte?: Date;
        $lte?: Date;
      } = {};

      if (query.from) {
        const startDate = new Date(query.from);

        if (Number.isNaN(startDate.getTime())) {
          throw new AppError("Invalid start date", 400);
        }

        dateFilter.$gte = startDate;
      }

      if (query.to) {
        const endDate = new Date(query.to);

        if (Number.isNaN(endDate.getTime())) {
          throw new AppError("Invalid end date", 400);
        }

        endDate.setHours(23, 59, 59, 999);
        dateFilter.$lte = endDate;
      }

      filter.createdAt = dateFilter;
    }

    const page = Math.max(1, Math.floor(query.page || 1));
    const limit = Math.min(
      100,
      Math.max(1, Math.floor(query.limit || 10))
    );

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("user", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      ActivityLog.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get Activity Log By ID
  static async getById(id: string | undefined) {
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid activity log ID", 400);
    }

    const log = await ActivityLog.findById(id)
      .populate("user", "name email role");

    if (!log) {
      throw new AppError("Activity log not found", 404);
    }

    return log;
  }
}
