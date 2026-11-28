import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";
import { ReportService } from "./report.service.js";
import { reportQuerySchema } from "./report.validation.js";

function getReportQuery(req: Request) {
  return getValidatedQuery(req, reportQuerySchema);
}

export const getOverviewReport = asyncHandler(async (req: Request, res: Response) => {
  const { from, to } = getReportQuery(req);
  const result = await ReportService.overview(from, to);
  res.json({ success: true, data: result });
});

export const getBookingReport = asyncHandler(async (req: Request, res: Response) => {
  const { from, to } = getReportQuery(req);
  const result = await ReportService.bookings(from, to);
  res.json({ success: true, data: result });
});

export const getInvoiceReport = asyncHandler(async (req: Request, res: Response) => {
  const { from, to } = getReportQuery(req);
  const result = await ReportService.invoices(from, to);
  res.json({ success: true, data: result });
});

export const getCollectionReport = asyncHandler(async (req: Request, res: Response) => {
  const { from, to } = getReportQuery(req);
  const result = await ReportService.collections(from, to);
  res.json({ success: true, data: result });
});

export const getExpenseReport = asyncHandler(async (req: Request, res: Response) => {
  const { from, to } = getReportQuery(req);
  const result = await ReportService.expenses(from, to);
  res.json({ success: true, data: result });
});

export const getEmployeeReport = asyncHandler(async (_req: Request, res: Response) => {
  const result = await ReportService.employees();
  res.json({ success: true, data: result });
});

export const exportReport = asyncHandler(async (req: Request, res: Response) => {
  const type = getRequiredParam(req, "type");
  const { from, to, format } = getReportQuery(req);
  const result = await ReportService.exportReport(type, from, to);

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