
import type { Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";

import * as customerService from "./customer.service.js";

import type { UpdateCustomerInput } from "./customer.types.js";
import {
  customerBookingQuerySchema,
  customerListQuerySchema
} from "./customer.validation.js";

import type {
  CustomerStatus
} from "../../database/models/customer.model.js";

function getUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(
      "Authentication required",
      401,
      "UNAUTHENTICATED"
    );
  }

  return req.user.id;
}

export const createCustomer = asyncHandler(
  async (req: Request, res: Response) => {
    const customer = await customerService.createCustomer(
      req.body,
      getUserId(req)
    );

    res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: { customer }
    });
  }
);

export const listCustomers = asyncHandler(
  async (req: Request, res: Response) => {
    const query = getValidatedQuery(req, customerListQuerySchema);

    const result = await customerService.listCustomers(query);

    res.status(200).json({
      success: true,
      data: result.customers,
      pagination: result.pagination
    });
  }
);

export const getCustomer = asyncHandler(
  async (req: Request, res: Response) => {
    const customer = await customerService.getCustomerById(
      getRequiredParam(req, "id")
    );

    res.status(200).json({
      success: true,
      data: { customer }
    });
  }
);

export const updateCustomer = asyncHandler(
  async (req: Request, res: Response) => {
    const customer = await customerService.updateCustomer(
      getRequiredParam(req, "id"),
      req.body as UpdateCustomerInput,
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: { customer }
    });
  }
);

export const updateCustomerStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const customer = await customerService.updateCustomerStatus(
      getRequiredParam(req, "id"),
      req.body.status as CustomerStatus,
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: "Customer status updated successfully",
      data: { customer }
    });
  }
);

export const archiveCustomer = asyncHandler(
  async (req: Request, res: Response) => {
    const customer = await customerService.archiveCustomer(
      getRequiredParam(req, "id"),
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: "Customer archived successfully",
      data: { customer }
    });
  }
);

export const customerBookings = asyncHandler(
  async (req: Request, res: Response) => {
    const { page, limit } = getValidatedQuery(
      req,
      customerBookingQuerySchema
    );

    const result = await customerService.getCustomerBookings(
      getRequiredParam(req, "id"),
      page,
      limit
    );

    res.status(200).json({
      success: true,
      data: result.bookings,
      pagination: result.pagination
    });
  }
);
