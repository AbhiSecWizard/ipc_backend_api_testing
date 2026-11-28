import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { ReportService } from "./report.service.js";

export const getOverviewReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReportService.overview(
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined
  );

  res.json({ success: true, data: result });
});

export const getBookingReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReportService.bookings(
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined
  );

  res.json({ success: true, data: result });
});

export const getInvoiceReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReportService.invoices(
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined
  );

  res.json({ success: true, data: result });
});

export const getCollectionReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReportService.collections(
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined
  );

  res.json({ success: true, data: result });
});

export const getExpenseReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReportService.expenses(
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined
  );

  res.json({ success: true, data: result });
});

export const getEmployeeReport = asyncHandler(async (_req: Request, res: Response) => {
  const result = await ReportService.employees();
  res.json({ success: true, data: result });
});

export const exportReport = asyncHandler(async (req: Request, res: Response) => {
  const type = String(req.params.type);
  const format = String(req.query.format ?? "json");

  const result = await ReportService.exportReport(
    type,
    req.query.from ? new Date(String(req.query.from)) : undefined,
    req.query.to ? new Date(String(req.query.to)) : undefined
  );

  if (format === "csv") {
    const csv = ReportService.toCsv(result);

    res
      .status(200)
      .setHeader("Content-Type", "text/csv; charset=utf-8")
      .setHeader("Content-Disposition", `attachment; filename="${type}-report.csv"`)
      .send(csv);

    return;
  }

  res.json({ success: true, data: result });
});