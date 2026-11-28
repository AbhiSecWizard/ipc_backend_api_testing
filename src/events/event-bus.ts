
import { EventEmitter } from "node:events";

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
