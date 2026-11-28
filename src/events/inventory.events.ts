
import { publishEvent } from "./event-bus.js";

export function inventoryLowStock(payload: {
  productId: string;
  productName: string;
  availableQuantity: number;
}): void {
  publishEvent("inventory.low_stock", payload);
}
