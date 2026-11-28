
import { publishEvent } from "./event-bus.js";

export function complaintCreated(payload: {
  complaintId: string;
  customerId: string;
  category: string;
}): void {
  publishEvent("complaint.created", payload);
}
