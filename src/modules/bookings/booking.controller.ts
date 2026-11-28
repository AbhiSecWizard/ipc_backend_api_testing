import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { BookingService } from "./booking.service.js";
import { getRequiredParam } from "../../shared/utils/request.js";

import type {
  CreateBookingInput,
  UpdateBookingInput,
} from "./booking.types.js";
import { bookingQuerySchema } from "./booking.validation.js";
import { getValidatedQuery } from "../../shared/utils/request.js";

import type {
  BookingStatus,
} from "../../database/models/booking.model.js";

export class BookingController {
  static async create(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const booking = await BookingService.create(
        req.body as CreateBookingInput,
        req.user!.id
      );

      res.status(201).json({
        success: true,
        message: "Booking created successfully",
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const booking = await BookingService.getById(
        getRequiredParam(req, "id")
      );

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  }

  static async list(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await BookingService.list(
        getValidatedQuery(req, bookingQuerySchema)
      );

      res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const booking = await BookingService.update(
        getRequiredParam(req, "id"),
        req.body as UpdateBookingInput,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Booking updated successfully",
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const booking = await BookingService.updateStatus(
        getRequiredParam(req, "id"),
        req.body.status as BookingStatus,
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Booking status updated successfully",
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  }

  static async remove(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      await BookingService.softDelete(
        getRequiredParam(req, "id"),
        req.user!.id
      );

      res.status(200).json({
        success: true,
        message: "Booking deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }

  static async customerHistory(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);

      const result = await BookingService.customerHistory(
        getRequiredParam(req, "customerId"),
        page,
        limit
      );

      res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }
}