
import { EventEmitter } from "node:events";
import type { NotificationDocument } from "../database/models/notification.model.js";

export interface BookingCreatedEvent {
  bookingId: string;
  bookingCode: string;
  customerId: string;
}

export interface PaymentCompletedEvent {
  paymentId: string;
  invoiceId: string;
  amount: number;
}

export interface ComplaintCreatedEvent {
  complaintId: string;
  customerId: string;
  category: string;
}

export interface InventoryLowStockEvent {
  productId: string;
  productName: string;
  availableQuantity: number;
}

export interface ERPEventMap {
  "booking.created": BookingCreatedEvent;
  "payment.completed": PaymentCompletedEvent;
  "complaint.created": ComplaintCreatedEvent;
  "inventory.low_stock": InventoryLowStockEvent;
}

export interface NotificationRequestedEvent {
  userIds: string[];
  title: string;
  message: string;
  type?: NotificationDocument["type"];
  priority?: "low" | "normal" | "high";
  entityType?: string;
  entityId?: string;
  actionUrl?: string;
  expiresAt?: Date;
}

export interface ActivityLogRequestedEvent {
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

export interface IntegrationEventMap {
  "notification.requested": NotificationRequestedEvent;
  "activity-log.requested": ActivityLogRequestedEvent;
}

const eventBus = new EventEmitter();

eventBus.setMaxListeners(50);

export function publishEvent<K extends keyof ERPEventMap>(
  event: K,
  payload: ERPEventMap[K]
): void {
  eventBus.emit(event, payload);
}

export function subscribeEvent<K extends keyof ERPEventMap>(
  event: K,
  handler: (payload: ERPEventMap[K]) => void | Promise<void>
): void {
  eventBus.on(event, (payload: ERPEventMap[K]) => {
    void Promise.resolve(handler(payload)).catch((error) => {
      console.error(`Event handler failed: ${event}`, error);
    });
  });
}

export function onIntegrationEvent<K extends keyof IntegrationEventMap>(
  event: K,
  handler: (payload: IntegrationEventMap[K]) => void | Promise<void>
): void {
  eventBus.on(event, (payload: IntegrationEventMap[K]) => {
    void Promise.resolve(handler(payload)).catch((error) => {
      console.error(`Integration event handler failed: ${event}`, error);
    });
  });
}
