
import { onIntegrationEvent } from "./event-bus.js";
import { NotificationService } from "../modules/notifications/notification.service.js";
import { ActivityLogService } from "../modules/activity-logs/activity-log.service.js";

export function registerEventHandlers(): void {
  onIntegrationEvent("notification.requested", async (event) => {
    if (!event.userIds.length) return;

    await NotificationService.createForUsers(event.userIds, {
      title: event.title,
      message: event.message,
      type: event.type,
      priority: event.priority ?? "normal",
      entityType: event.entityType,
      entityId: event.entityId,
      actionUrl: event.actionUrl
    });
  });

  onIntegrationEvent("activity-log.requested", async (event) => {
    await ActivityLogService.create({
      userId: event.userId,
      action: event.action,
      module: event.module,
      description: event.description,
      entityType: event.entityType,
      entityId: event.entityId,
      metadata: event.metadata,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent
    });
  });
}
