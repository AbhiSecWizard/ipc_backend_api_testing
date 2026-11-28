import { Router } from "express";

import { BookingController } from
  "./booking.controller.js";

import {
  createBookingSchema,
  updateBookingSchema,
  updateBookingStatusSchema,
  bookingQuerySchema,
} from "./booking.validation.js";

import { authMiddleware } from
  "../../middleware/auth.middleware.js";

import { validateBody } from
  "../../middleware/validate.middleware.js";

import { validateQuery } from
  "../../middleware/validate-query.middleware.js";

const router = Router();

// All booking endpoints require authentication.
router.use(authMiddleware);

// Customer booking history.
router.get(
  "/customer/:customerId/history",
  BookingController.customerHistory
);

// List and filter bookings.
router.get(
  "/",
  validateQuery(bookingQuerySchema),
  BookingController.list
);

// Create booking.
router.post(
  "/",
  validateBody(createBookingSchema),
  BookingController.create
);

// Update booking status.
router.patch(
  "/:id/status",
  validateBody(updateBookingStatusSchema),
  BookingController.updateStatus
);

// Get booking details.
router.get(
  "/:id",
  BookingController.getById
);

// Update booking.
router.patch(
  "/:id",
  validateBody(updateBookingSchema),
  BookingController.update
);

// Soft-delete booking.
router.delete(
  "/:id",
  BookingController.remove
);

export default router;