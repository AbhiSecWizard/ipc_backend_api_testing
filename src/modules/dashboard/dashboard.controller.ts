
import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as dashboardService from "./dashboard.service.js";

import type {
  DashboardDateRangeQuery
} from "./dashboard.validation.js";

function getDateRange(
  query: DashboardDateRangeQuery
) {
  if (!query.from || !query.to) {
    return undefined;
  }

  const from = new Date(`${query.from}T00:00:00.000Z`);

  const to = new Date(`${query.to}T23:59:59.999Z`);

  return { from, to };
}

function getQuery(
  req: Request
): DashboardDateRangeQuery {
  return req.query as unknown as DashboardDateRangeQuery;
}

export const overview = asyncHandler(
  async (req: Request, res: Response) => {
    const range = getDateRange(getQuery(req));

    const data = await dashboardService.getOverview(range);

    res.status(200).json({
      success: true,
      data
    });
  }
);

export const bookings = asyncHandler(
  async (req: Request, res: Response) => {
    const range = getDateRange(getQuery(req));

    const data =
      await dashboardService.getBookingStatistics(range);

    res.status(200).json({
      success: true,
      data
    });
  }
);

export const revenue = asyncHandler(
  async (req: Request, res: Response) => {
    const range = getDateRange(getQuery(req));

    const data =
      await dashboardService.getRevenueStatistics(range);

    res.status(200).json({
      success: true,
      data
    });
  }
);

export const services = asyncHandler(
  async (req: Request, res: Response) => {
    const range = getDateRange(getQuery(req));

    const data =
      await dashboardService.getServiceStatistics(range);

    res.status(200).json({
      success: true,
      data
    });
  }
);

export const recentActivity = asyncHandler(
  async (_req: Request, res: Response) => {
    const data =
      await dashboardService.getRecentActivity(10);

    res.status(200).json({
      success: true,
      data
    });
  }
);
