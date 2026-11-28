import {
  startInvoiceScheduler,
  stopInvoiceScheduler
} from "./invoice.scheduler.js";

export function startSchedulers(): void {
  startInvoiceScheduler();
}

export function stopSchedulers(): void {
  stopInvoiceScheduler();
}
