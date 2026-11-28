import type { Request, Response } from "express";

import { asyncHandler } from "../../shared/utils/async-handler.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";
import * as invoiceService from "./invoice.service.js";
import { invoiceListQuerySchema } from "./invoice.validation.js";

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
      getValidatedQuery(req, invoiceListQuerySchema)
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
      getRequiredParam(req, "id")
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
      getRequiredParam(req, "id"),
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
      getRequiredParam(req, "id"),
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
      getRequiredParam(req, "id"),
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
    const { page, limit } = getValidatedQuery(
      req,
      invoiceListQuerySchema
    );

    const result = await invoiceService.getCustomerInvoices(
      getRequiredParam(req, "customerId"),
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