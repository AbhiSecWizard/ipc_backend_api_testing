
import { Invoice } from "../../database/models/invoice.model.js";

let timer: NodeJS.Timeout | undefined;
let isRunning = false;

export async function updateOverdueInvoices(): Promise<number> {
  const result = await Invoice.updateMany(
    {
      status: { $in: ["issued", "partially_paid"] },
      dueDate: { $lt: new Date() },
      balanceDue: { $gt: 0 }
    },
    {
      $set: { status: "overdue" }
    }
  );

  return result.modifiedCount ?? 0;
}

export function startInvoiceScheduler(): void {
  if (timer) return;

  const run = async (): Promise<void> => {
    if (isRunning) return;

    isRunning = true;

    try {
      const count = await updateOverdueInvoices();

      if (count > 0) {
        console.info(`Overdue invoices updated: ${count}`);
      }
    } catch (error) {
      console.error("Invoice scheduler error:", error);
    } finally {
      isRunning = false;
    }
  };

  void run();

  timer = setInterval(() => {
    void run();
  }, 15 * 60 * 1000);

  timer.unref();
}

export function stopInvoiceScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }
}
