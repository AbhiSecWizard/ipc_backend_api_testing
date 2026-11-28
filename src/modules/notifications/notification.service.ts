import { Types } from "mongoose";
import { Notification } from "../../database/models/notification.model.js";
import { AppError } from "../../shared/errors/app-error.js";

export class NotificationService {
  static async create(data: any) {
    return Notification.create({
      recipient: new Types.ObjectId(data.recipientId),
      title: data.title,
      message: data.message,
      type: data.type,
      priority: data.priority,
      entityType: data.entityType,
      entityId: data.entityId,
      actionUrl: data.actionUrl,
      expiresAt: data.expiresAt
    });
  }

  static async createForUsers(userIds: string[], data: any) {
    const recipients = [...new Set(userIds)];

    if (!recipients.length) return [];

    return Notification.insertMany(
      recipients.map(recipientId => ({
        recipient: new Types.ObjectId(recipientId),
        title: data.title,
        message: data.message,
        type: data.type ?? "general",
        priority: data.priority ?? "normal",
        entityType: data.entityType,
        entityId: data.entityId,
        actionUrl: data.actionUrl,
        expiresAt: data.expiresAt
      }))
    );
  }

  static async list(userId: string, query: any) {
    const filter: Record<string, any> = {
      recipient: new Types.ObjectId(userId)
    };

    if (query.isRead !== undefined) filter.isRead = query.isRead === "true";
    if (query.type) filter.type = query.type;

    const skip = (query.page - 1) * query.limit;

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({
        recipient: new Types.ObjectId(userId),
        isRead: false
      })
    ]);

    return {
      items,
      unreadCount,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        pages: Math.ceil(total / query.limit)
      }
    };
  }

  static async unreadCount(userId: string) {
    const count = await Notification.countDocuments({
      recipient: new Types.ObjectId(userId),
      isRead: false
    });

    return { unreadCount: count };
  }

  static async markRead(id: string, userId: string) {
    const notification = await Notification.findOne({
      _id: id,
      recipient: userId
    });

    if (!notification) throw new AppError("Notification not found", 404);

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    }

    return notification;
  }

  static async markAllRead(userId: string) {
    const result = await Notification.updateMany(
      {
        recipient: new Types.ObjectId(userId),
        isRead: false
      },
      {
        $set: {
          isRead: true,
          readAt: new Date()
        }
      }
    );

    return { modifiedCount: result.modifiedCount };
  }

  static async delete(id: string, userId: string) {
    const result = await Notification.deleteOne({
      _id: id,
      recipient: new Types.ObjectId(userId)
    });

    if (result.deletedCount === 0) {
      throw new AppError("Notification not found", 404);
    }

    return { message: "Notification deleted successfully" };
  }
}