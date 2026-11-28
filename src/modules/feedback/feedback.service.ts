
import mongoose, {
  Types,
  type FilterQuery
} from "mongoose";

import {
  Feedback,
  type IFeedback
} from "../../database/models/feedback.model.js";

import { Customer } from "../../database/models/customer.model.js";
import { Service } from "../../database/models/service.model.js";
import { Booking } from "../../database/models/booking.model.js";

import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateFeedbackInput,
  UpdateFeedbackInput,
  FeedbackQuery
} from "./feedback.types.js";

function validateId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(
      "Invalid MongoDB ID",
      400,
      "INVALID_ID"
    );
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function validateReferences(
  customerId: string,
  serviceId: string,
  bookingId?: string
) {
  const [customer, service] = await Promise.all([
    Customer.findOne({
      _id: customerId,
      status: "active"
    }),

    Service.findOne({
      _id: serviceId,
      status: "Active",
      isDeleted: false
    })
  ]);

  if (!customer) {
    throw new AppError(
      "Customer not found or inactive",
      404,
      "CUSTOMER_NOT_FOUND"
    );
  }

  if (!service) {
    throw new AppError(
      "Service not found or inactive",
      404,
      "SERVICE_NOT_FOUND"
    );
  }

  if (bookingId) {
    const booking = await Booking.findOne({
      _id: bookingId,
      customerId,
      serviceId,
      status: "Completed",
      isDeleted: false
    });

    if (!booking) {
      throw new AppError(
        "Feedback booking must be a completed booking belonging to the selected customer and service",
        400,
        "INVALID_FEEDBACK_BOOKING"
      );
    }
  }
}

// --------------------------------------------------
// CREATE FEEDBACK
// --------------------------------------------------

export async function createFeedback(
  input: CreateFeedbackInput,
  userId: string
) {
  await validateReferences(
    input.customerId,
    input.serviceId,
    input.bookingId
  );

  try {
    return await Feedback.create({
      customerId: new Types.ObjectId(input.customerId),

      serviceId: new Types.ObjectId(input.serviceId),

      bookingId: input.bookingId
        ? new Types.ObjectId(input.bookingId)
        : null,

      rating: input.rating,
      comment: input.comment,
      date: input.date,

      createdBy: new Types.ObjectId(userId)
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(
        "Feedback already exists for this booking",
        409,
        "FEEDBACK_ALREADY_EXISTS"
      );
    }

    throw error;
  }
}

// --------------------------------------------------
// LIST FEEDBACK
// --------------------------------------------------

export async function listFeedback(
  query: FeedbackQuery
) {
  const filter: FilterQuery<IFeedback> = {
    isDeleted: false
  };

  if (query.rating !== undefined) {
    filter.rating = query.rating;
  }

  if (query.serviceId) {
    filter.serviceId = new Types.ObjectId(
      query.serviceId
    );
  }

  if (query.customerId) {
    filter.customerId = new Types.ObjectId(
      query.customerId
    );
  }

  if (query.from || query.to) {
    const dateFilter: Record<string, string> = {};

    if (query.from) dateFilter.$gte = query.from;
    if (query.to) dateFilter.$lte = query.to;

    filter.date = dateFilter as FilterQuery<IFeedback>["date"];
  }

  if (query.search) {
    const regex = new RegExp(
      escapeRegex(query.search),
      "i"
    );

    const [customers, services] = await Promise.all([
      Customer.find({ name: regex })
        .select("_id")
        .limit(100)
        .lean(),

      Service.find({ name: regex })
        .select("_id")
        .limit(100)
        .lean()
    ]);

    filter.$or = [
      { comment: regex },
      {
        customerId: {
          $in: customers.map((customer) => customer._id)
        }
      },
      {
        serviceId: {
          $in: services.map((service) => service._id)
        }
      }
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const sort: Record<string, 1 | -1> = {
    [query.sortBy]: query.sortOrder === "asc" ? 1 : -1
  };

  const [feedback, total] = await Promise.all([
    Feedback.find(filter)
      .populate("customerId", "name phone customerCode")
      .populate("serviceId", "name price")
      .populate("bookingId", "bookingCode date status")
      .sort(sort)
      .skip(skip)
      .limit(query.limit)
      .lean(),

    Feedback.countDocuments(filter)
  ]);

  return {
    feedback,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

// --------------------------------------------------
// GET FEEDBACK DETAILS
// --------------------------------------------------

export async function getFeedbackById(id: string) {
  validateId(id);

  const feedback = await Feedback.findOne({
    _id: id,
    isDeleted: false
  })
    .populate("customerId")
    .populate("serviceId")
    .populate("bookingId");

  if (!feedback) {
    throw new AppError(
      "Feedback not found",
      404,
      "FEEDBACK_NOT_FOUND"
    );
  }

  return feedback;
}

// --------------------------------------------------
// UPDATE FEEDBACK
// --------------------------------------------------

export async function updateFeedback(
  id: string,
  input: UpdateFeedbackInput,
  userId: string
) {
  validateId(id);

  const feedback = await Feedback.findOne({
    _id: id,
    isDeleted: false
  });

  if (!feedback) {
    throw new AppError(
      "Feedback not found",
      404,
      "FEEDBACK_NOT_FOUND"
    );
  }

  const customerId =
    input.customerId ?? String(feedback.customerId);

  const serviceId =
    input.serviceId ?? String(feedback.serviceId);

  const bookingId =
    input.bookingId === undefined
      ? feedback.bookingId
        ? String(feedback.bookingId)
        : undefined
      : input.bookingId ?? undefined;

  await validateReferences(
    customerId,
    serviceId,
    bookingId
  );

  feedback.customerId = new Types.ObjectId(customerId);

  feedback.serviceId = new Types.ObjectId(serviceId);

  feedback.bookingId = bookingId
    ? new Types.ObjectId(bookingId)
    : null;

  if (input.rating !== undefined) {
    feedback.rating = input.rating;
  }

  if (input.comment !== undefined) {
    feedback.comment = input.comment;
  }

  if (input.date !== undefined) {
    feedback.date = input.date;
  }

  feedback.updatedBy = new Types.ObjectId(userId);

  try {
    await feedback.save();
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(
        "Feedback already exists for this booking",
        409,
        "FEEDBACK_ALREADY_EXISTS"
      );
    }

    throw error;
  }

  return feedback;
}

// --------------------------------------------------
// FEEDBACK SUMMARY
// --------------------------------------------------

export async function getFeedbackSummary() {
  const [summary] = await Feedback.aggregate([
    {
      $match: {
        isDeleted: false
      }
    },
    {
      $group: {
        _id: null,

        totalReviews: {
          $sum: 1
        },

        averageRating: {
          $avg: "$rating"
        },

        rating1: {
          $sum: {
            $cond: [{ $eq: ["$rating", 1] }, 1, 0]
          }
        },

        rating2: {
          $sum: {
            $cond: [{ $eq: ["$rating", 2] }, 1, 0]
          }
        },

        rating3: {
          $sum: {
            $cond: [{ $eq: ["$rating", 3] }, 1, 0]
          }
        },

        rating4: {
          $sum: {
            $cond: [{ $eq: ["$rating", 4] }, 1, 0]
          }
        },

        rating5: {
          $sum: {
            $cond: [{ $eq: ["$rating", 5] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        totalReviews: 1,
        averageRating: {
          $round: ["$averageRating", 2]
        },
        distribution: {
          1: "$rating1",
          2: "$rating2",
          3: "$rating3",
          4: "$rating4",
          5: "$rating5"
        }
      }
    }
  ]);

  return summary ?? {
    totalReviews: 0,
    averageRating: 0,
    distribution: {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0
    }
  };
}

// --------------------------------------------------
// DELETE FEEDBACK
// --------------------------------------------------

export async function archiveFeedback(
  id: string,
  userId: string
) {
  validateId(id);

  const feedback = await Feedback.findOne({
    _id: id,
    isDeleted: false
  });

  if (!feedback) {
    throw new AppError(
      "Feedback not found",
      404,
      "FEEDBACK_NOT_FOUND"
    );
  }

  feedback.isDeleted = true;
  feedback.deletedAt = new Date();
  feedback.deletedBy = new Types.ObjectId(userId);
  feedback.updatedBy = new Types.ObjectId(userId);

  await feedback.save();

  return {
    id: String(feedback._id)
  };
}
