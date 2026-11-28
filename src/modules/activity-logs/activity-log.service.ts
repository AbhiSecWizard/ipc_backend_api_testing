import { Types } from "mongoose";
import { ActivityLog } from "../../database/models/activity-log.model.js";
import { AppError } from "../../shared/errors/app-error.js";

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

export class ActivityLogService {
  static async create(data: CreateActivityLogInput) {
    return ActivityLog.create({
      user: data.userId ? new Types.ObjectId(data.userId) : undefined,
      action: data.action,
      module: data.module,
      description: data.description,
      entityType: data.entityType,
      entityId: data.entityId ? new Types.ObjectId(data.entityId) : undefined,
      metadata: data.metadata ?? {},
      ipAddress: data.ipAddress,
      userAgent: data.userAgent
    });
  }

  static async list(query: any) {
    const filter: Record<string, any> = {};

    if (query.userId) filter.user = query.userId;
    if (query.module) filter.module = query.module;
    if (query.action) filter.action = query.action;

    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = new Date(query.from);
      if (query.to) {
        const end = new Date(query.to);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("user", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      ActivityLog.countDocuments(filter)
    ]);

    return {
      items,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        pages: Math.ceil(total / query.limit)
      }
    };
  }

  static async getById(id: string) {
    const log = await ActivityLog.findById(id).populate("user", "name email role");

    if (!log) throw new AppError("Activity log not found", 404);
    return log;
  }
}