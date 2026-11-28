
import { publishEvent } from "./event-bus.js";

export function bookingCreated(payload: {
  bookingId: string;
  bookingCode: string;
  customerId: string;
}): void {
  publishEvent("booking.created", payload);
}
