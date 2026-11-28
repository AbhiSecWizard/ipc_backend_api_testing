
import { publishEvent } from "./event-bus.js";

export function paymentCompleted(payload: {
  paymentId: string;
  invoiceId: string;
  amount: number;
}): void {
  publishEvent("payment.completed", payload);
}
