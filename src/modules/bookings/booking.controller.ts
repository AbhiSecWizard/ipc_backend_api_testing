import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { BookingService } from "./booking.service.js";

import type {
  CreateBookingInput,
  UpdateBookingInput,
  BookingQuery,
} from "./booking.types.js";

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
        req.params.id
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
        req.validatedQuery as BookingQuery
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
        req.params.id,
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
        req.params.id,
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
        req.params.id,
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
        req.params.customerId,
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