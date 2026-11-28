import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as invoiceService from "./invoice.service.js";

export const createInvoice = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await invoiceService.createInvoice(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      data,
    });
  }
);

export const getInvoices = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await invoiceService.getInvoices(
      req.query as never
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

export const getInvoiceById = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await invoiceService.getInvoiceById(
      req.params.id!
    );

    res.status(200).json({
      success: true,
      data,
    });
  }
);

export const updateInvoice = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await invoiceService.updateInvoice(
      req.params.id!,
      req.body,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Invoice updated successfully",
      data,
    });
  }
);

export const issueInvoice = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await invoiceService.issueInvoice(
      req.params.id!,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Invoice issued successfully",
      data,
    });
  }
);

export const cancelInvoice = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await invoiceService.cancelInvoice(
      req.params.id!,
      req.body.reason,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Invoice cancelled successfully",
      data,
    });
  }
);

export const getCustomerInvoices = asyncHandler(
  async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const result = await invoiceService.getCustomerInvoices(
      req.params.customerId!,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }
);

export const getInvoiceSummary = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await invoiceService.getInvoiceSummary();

    res.status(200).json({
      success: true,
      data,
    });
  }
);