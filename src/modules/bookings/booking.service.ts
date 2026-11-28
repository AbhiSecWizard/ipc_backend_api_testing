
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";

import { Booking } from "../../database/models/booking.model.js";
import { Customer } from "../../database/models/customer.model.js";
import { Service } from "../../database/models/service.model.js";
import { JobCard } from "../../database/models/job-card.model.js";

import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateBookingInput,
  UpdateBookingInput,
  BookingQuery,
} from "./booking.types.js";

import type {
  BookingStatus,
} from "../../database/models/booking.model.js";

const TERMINAL_STATUSES: BookingStatus[] = [
  "Completed",
  "Cancelled",
];

function createBookingCode(): string {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const random = randomBytes(3)
    .toString("hex")
    .toUpperCase();

  return `BK-${date}-${random}`;
}

function calculateFinalAmount(
  price: number,
  discount: number
): number {
  return Math.max(0, price - discount);
}

async function getActiveCustomer(customerId: string) {
  const customer = await Customer.findOne({
    _id: customerId,
    status: "active",
    isDeleted: false,
  });

  if (!customer) {
    throw new AppError(
      "Customer not found or inactive",
      404,
      "CUSTOMER_NOT_FOUND"
    );
  }

  return customer;
}

async function getActiveService(serviceId: string) {
  const service = await Service.findOne({
    _id: serviceId,
    status: "active",
    isDeleted: false,
  });

  if (!service) {
    throw new AppError(
      "Service not found or inactive",
      404,
      "SERVICE_NOT_FOUND"
    );
  }

  return service;
}

export class BookingService {
  static async create(
    input: CreateBookingInput,
    userId: string
  ) {
    await getActiveCustomer(input.customerId);

    const service = await getActiveService(input.serviceId);

    const price = Number(service.price);
    const discount = input.discount ?? 0;

    if (discount > price) {
      throw new AppError(
        "Discount cannot exceed service price",
        400,
        "INVALID_DISCOUNT"
      );
    }

    const booking = await Booking.create({
      bookingCode: createBookingCode(),

      customerId: new Types.ObjectId(input.customerId),
      serviceId: new Types.ObjectId(input.serviceId),

      date: input.date,
      time: input.time,
      address: input.address,

      technicianId: null,

      price,
      discount,
      finalAmount: calculateFinalAmount(price, discount),

      status: "Pending",
      notes: input.notes,

      createdBy: new Types.ObjectId(userId),
    });

    return booking;
  }

  static async getById(id: string) {
    const booking = await Booking.findOne({
      _id: id,
      isDeleted: false,
    })
      .populate("customerId")
      .populate("serviceId")
      .populate("technicianId");

    if (!booking) {
      throw new AppError(
        "Booking not found",
        404,
        "BOOKING_NOT_FOUND"
      );
    }

    return booking;
  }

  static async list(query: BookingQuery) {
    const {
      page,
      limit,
      search,
      status,
      serviceId,
      technicianId,
      from,
      to,
      sortBy,
      sortOrder,
    } = query;

    const filter: Record<string, unknown> = {
      isDeleted: false,
    };

    if (status) {
      filter.status = status;
    }

    if (serviceId) {
      filter.serviceId = new Types.ObjectId(serviceId);
    }

    if (technicianId) {
      filter.technicianId = new Types.ObjectId(technicianId);
    }

    if (from || to) {
      const dateFilter: Record<string, string> = {};

      if (from) dateFilter.$gte = from;
      if (to) dateFilter.$lte = to;

      filter.date = dateFilter;
    }

    if (search) {
      const regex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      filter.$or = [
        { bookingCode: regex },
        { address: regex },
        { notes: regex },
      ];
    }

    const skip = (page - 1) * limit;

    const sort: Record<string, 1 | -1> = {
      [sortBy ?? "date"]: sortOrder === "asc" ? 1 : -1,
      time: 1,
    };

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate("customerId", "name phone customerCode")
        .populate("serviceId", "name price durationMinutes")
        .populate(
          "technicianId",
          "name mobile employeeCode designation availability"
        )
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),

      Booking.countDocuments(filter),
    ]);

    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async update(
    id: string,
    input: UpdateBookingInput,
    userId: string
  ) {
    const booking = await Booking.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!booking) {
      throw new AppError(
        "Booking not found",
        404,
        "BOOKING_NOT_FOUND"
      );
    }

    if (TERMINAL_STATUSES.includes(booking.status)) {
      throw new AppError(
        "Completed or cancelled bookings cannot be edited",
        400,
        "BOOKING_NOT_EDITABLE"
      );
    }

    // Prevent editing a booking after its job card is generated.
    const existingJobCard = await JobCard.exists({
      bookingId: booking._id,
      isDeleted: false,
    });

    if (existingJobCard) {
      throw new AppError(
        "Booking cannot be edited after its job card has been generated",
        409,
        "BOOKING_HAS_JOB_CARD"
      );
    }

    if (input.customerId) {
      await getActiveCustomer(input.customerId);
      booking.customerId = new Types.ObjectId(input.customerId);
    }

    if (input.serviceId) {
      const service = await getActiveService(input.serviceId);

      booking.serviceId = new Types.ObjectId(input.serviceId);
      booking.price = Number(service.price);
    }

    if (input.date !== undefined) {
      booking.date = input.date;
    }

    if (input.time !== undefined) {
      booking.time = input.time;
    }

    if (input.address !== undefined) {
      booking.address = input.address;
    }

    if (input.notes !== undefined) {
      booking.notes = input.notes;
    }

    if (input.discount !== undefined) {
      booking.discount = input.discount;
    }

    if (booking.discount > booking.price) {
      throw new AppError(
        "Discount cannot exceed service price",
        400,
        "INVALID_DISCOUNT"
      );
    }

    booking.finalAmount = calculateFinalAmount(
      booking.price,
      booking.discount
    );

    booking.updatedBy = new Types.ObjectId(userId);

    await booking.save();

    return booking;
  }

  static async updateStatus(
    id: string,
    status: BookingStatus,
    userId: string
  ) {
    const booking = await Booking.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!booking) {
      throw new AppError(
        "Booking not found",
        404,
        "BOOKING_NOT_FOUND"
      );
    }

    if (TERMINAL_STATUSES.includes(booking.status)) {
      throw new AppError(
        "Completed or cancelled bookings cannot change status",
        400,
        "BOOKING_STATUS_LOCKED"
      );
    }

    if (status === "Assigned" && !booking.technicianId) {
      throw new AppError(
        "Assign a technician before marking the booking as Assigned",
        400,
        "TECHNICIAN_REQUIRED"
      );
    }

    if (
      status === "In Progress" &&
      !booking.technicianId
    ) {
      throw new AppError(
        "Assign a technician before starting the booking",
        400,
        "TECHNICIAN_REQUIRED"
      );
    }

    booking.status = status;
    booking.updatedBy = new Types.ObjectId(userId);

    await booking.save();

    return booking;
  }

  static async softDelete(
    id: string,
    userId: string
  ) {
    const booking = await Booking.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!booking) {
      throw new AppError(
        "Booking not found",
        404,
        "BOOKING_NOT_FOUND"
      );
    }

    // Prevent deleting a booking while its job card exists.
    const existingJobCard = await JobCard.exists({
      bookingId: booking._id,
      isDeleted: false,
    });

    if (existingJobCard) {
      throw new AppError(
        "Booking cannot be deleted while its job card exists",
        409,
        "BOOKING_HAS_JOB_CARD"
      );
    }

    booking.isDeleted = true;
    booking.deletedAt = new Date();
    booking.deletedBy = new Types.ObjectId(userId);

    await booking.save();

    return booking;
  }

  static async customerHistory(
    customerId: string,
    page: number,
    limit: number
  ) {
    const customer = await Customer.findOne({
      _id: customerId,
      isDeleted: false,
    });

    if (!customer) {
      throw new AppError(
        "Customer not found",
        404,
        "CUSTOMER_NOT_FOUND"
      );
    }

    const filter = {
      customerId: new Types.ObjectId(customerId),
      isDeleted: false,
    };

    const skip = (page - 1) * limit;

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate("serviceId", "name price durationMinutes")
        .populate(
          "technicianId",
          "name mobile employeeCode designation availability"
        )
        .sort({ date: -1, time: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Booking.countDocuments(filter),
    ]);

    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
