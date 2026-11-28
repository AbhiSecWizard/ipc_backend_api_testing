
import { randomBytes } from "node:crypto";

import mongoose, { Types, type FilterQuery } from "mongoose";

import {
  JobCard,
  type IJobCard,
  type JobCardStatus,
} from "../../database/models/job-card.model.js";

import { Booking } from "../../database/models/booking.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { Service } from "../../database/models/service.model.js";

import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateJobCardInput,
  UpdateJobCardInput,
  UpdateJobCardStatusInput,
  AssignJobTechnicianInput,
  AddJobProgressInput,
  JobCardQuery,
} from "./job-card.types.js";

const ACTIVE_BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Assigned",
  "In Progress",
] as const;

const ACTIVE_JOB_CARD_STATUSES = [
  "Open",
  "In Progress",
  "On Hold",
] as const;

function generateJobCardCode(): string {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const random = randomBytes(3)
    .toString("hex")
    .toUpperCase();

  return `JC-${date}-${random}`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(
      "Invalid MongoDB ID",
      400,
      "INVALID_ID"
    );
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function getJobCard(id: string) {
  validateId(id);

  const jobCard = await JobCard.findOne({
    _id: id,
    isDeleted: false,
  });

  if (!jobCard) {
    throw new AppError(
      "Job card not found",
      404,
      "JOB_CARD_NOT_FOUND"
    );
  }

  return jobCard;
}

async function getActiveTechnician(id: Types.ObjectId) {
  const technician = await Employee.findOne({
    _id: id,
    isTechnician: true,
    status: "Active",
    isDeleted: false,
  });

  if (!technician) {
    throw new AppError(
      "Active technician not found",
      404,
      "TECHNICIAN_NOT_FOUND"
    );
  }

  if (technician.availability === "Off Duty") {
    throw new AppError(
      "Technician is currently off duty",
      409,
      "TECHNICIAN_OFF_DUTY"
    );
  }

  return technician;
}

async function refreshTechnicianAvailability(
  technicianId: Types.ObjectId
): Promise<void> {
  const technician = await Employee.findOne({
    _id: technicianId,
    isTechnician: true,
    isDeleted: false,
  });

  if (!technician || technician.status !== "Active") {
    return;
  }

  const [activeBooking, activeJobCard] = await Promise.all([
    Booking.exists({
      technicianId,
      isDeleted: false,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    }),

    JobCard.exists({
      technicianId,
      isDeleted: false,
      status: { $in: ACTIVE_JOB_CARD_STATUSES },
    }),
  ]);

  if (activeBooking || activeJobCard) {
    technician.availability = "On Job";
  } else if (technician.availability !== "Off Duty") {
    technician.availability = "Available";
  }

  await technician.save();
}

async function checkTechnicianSchedule(
  technicianId: Types.ObjectId,
  bookingId: Types.ObjectId,
  date: string,
  time: string,
  serviceId: Types.ObjectId
): Promise<void> {
  const service = await Service.findById(serviceId)
    .select("durationMinutes")
    .lean();

  const requestedStart =
    Number(time.slice(0, 2)) * 60 +
    Number(time.slice(3, 5));

  const requestedEnd =
    requestedStart + (service?.durationMinutes ?? 60);

  const bookings = await Booking.find({
    _id: { $ne: bookingId },
    technicianId,
    date,
    isDeleted: false,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  })
    .select("time serviceId")
    .lean();

  for (const booking of bookings) {
    const otherService = await Service.findById(
      booking.serviceId
    )
      .select("durationMinutes")
      .lean();

    const otherStart =
      Number(booking.time.slice(0, 2)) * 60 +
      Number(booking.time.slice(3, 5));

    const otherEnd =
      otherStart + (otherService?.durationMinutes ?? 60);

    if (
      requestedStart < otherEnd &&
      otherStart < requestedEnd
    ) {
      throw new AppError(
        "Technician already has another booking during this time",
        409,
        "TECHNICIAN_SCHEDULE_CONFLICT"
      );
    }
  }
}

function ensureEditable(jobCard: IJobCard): void {
  if (jobCard.status === "Completed") {
    throw new AppError(
      "Completed job cards cannot be modified",
      400,
      "JOB_CARD_LOCKED"
    );
  }
}

// --------------------------------------------------
// CREATE JOB CARD FROM BOOKING
// --------------------------------------------------

export async function createJobCard(
  input: CreateJobCardInput,
  userId: string
) {
  validateId(input.bookingId);

  const booking = await Booking.findOne({
    _id: input.bookingId,
    isDeleted: false,
  });

  if (!booking) {
    throw new AppError(
      "Booking not found",
      404,
      "BOOKING_NOT_FOUND"
    );
  }

  if (booking.status !== "Assigned" || !booking.technicianId) {
    throw new AppError(
      "Only bookings with an assigned technician can generate a job card",
      400,
      "BOOKING_NOT_ASSIGNED"
    );
  }

  const existing = await JobCard.findOne({
    bookingId: booking._id,
    isDeleted: false,
  });

  if (existing) {
    throw new AppError(
      "A job card already exists for this booking",
      409,
      "JOB_CARD_ALREADY_EXISTS"
    );
  }

  const technician = await getActiveTechnician(
    booking.technicianId
  );

  try {
    const jobCard = await JobCard.create({
      jobCardCode: generateJobCardCode(),

      bookingId: booking._id,
      customerId: booking.customerId,
      serviceId: booking.serviceId,
      technicianId: technician._id,

      status: "Open",
      priority: input.priority ?? "Normal",

      issueDescription:
        input.issueDescription ?? booking.notes ?? "",

      workDescription: input.workDescription ?? "",

      internalNotes: input.internalNotes ?? "",

      progressLogs: [
        {
          status: "Open",
          note: "Job card created from booking",
          updatedBy: new Types.ObjectId(userId),
          createdAt: new Date(),
        },
      ],

      createdBy: new Types.ObjectId(userId),
    });

    technician.availability = "On Job";
    technician.updatedBy = new Types.ObjectId(userId);

    await technician.save();

    return jobCard;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(
        "A job card already exists for this booking",
        409,
        "JOB_CARD_ALREADY_EXISTS"
      );
    }

    throw error;
  }
}

// --------------------------------------------------
// LIST JOB CARDS
// --------------------------------------------------

export async function listJobCards(query: JobCardQuery) {
  const filter: FilterQuery<IJobCard> = {
    isDeleted: false,
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.priority) {
    filter.priority = query.priority;
  }

  if (query.technicianId) {
    filter.technicianId = new Types.ObjectId(
      query.technicianId
    );
  }

  if (query.customerId) {
    filter.customerId = new Types.ObjectId(
      query.customerId
    );
  }

  if (query.bookingId) {
    filter.bookingId = new Types.ObjectId(
      query.bookingId
    );
  }

  if (query.from || query.to) {
    const dateFilter: Record<string, Date> = {};

    if (query.from) {
      dateFilter.$gte = new Date(
        `${query.from}T00:00:00.000Z`
      );
    }

    if (query.to) {
      dateFilter.$lte = new Date(
        `${query.to}T23:59:59.999Z`
      );
    }

    filter.createdAt =
      dateFilter as FilterQuery<IJobCard>["createdAt"];
  }

  if (query.search) {
    const regex = new RegExp(
      escapeRegex(query.search),
      "i"
    );

    filter.$or = [
      { jobCardCode: regex },
      { issueDescription: regex },
      { diagnosis: regex },
      { workDescription: regex },
      { workPerformed: regex },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const sort: Record<string, 1 | -1> = {
    [query.sortBy]:
      query.sortOrder === "asc" ? 1 : -1,
  };

  const [jobCards, total] = await Promise.all([
    JobCard.find(filter)
      .populate("bookingId", "bookingCode date time address status")
      .populate("customerId", "name mobile email customerCode")
      .populate("serviceId", "name price durationMinutes")
      .populate("technicianId", "name mobile employeeCode")
      .sort(sort)
      .skip(skip)
      .limit(query.limit)
      .lean(),

    JobCard.countDocuments(filter),
  ]);

  return {
    jobCards,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// --------------------------------------------------
// GET JOB CARD DETAILS
// --------------------------------------------------

export async function getJobCardById(id: string) {
  validateId(id);

  const jobCard = await JobCard.findOne({
    _id: id,
    isDeleted: false,
  })
    .populate("bookingId")
    .populate("customerId")
    .populate("serviceId")
    .populate("technicianId", "-salary");

  if (!jobCard) {
    throw new AppError(
      "Job card not found",
      404,
      "JOB_CARD_NOT_FOUND"
    );
  }

  return jobCard;
}

// --------------------------------------------------
// UPDATE JOB CARD INFORMATION
// --------------------------------------------------

export async function updateJobCard(
  id: string,
  input: UpdateJobCardInput,
  userId: string
) {
  const jobCard = await getJobCard(id);

  ensureEditable(jobCard);

  Object.assign(jobCard, input);

  jobCard.updatedBy = new Types.ObjectId(userId);

  await jobCard.save();

  return jobCard;
}

// --------------------------------------------------
// CHANGE JOB CARD STATUS
// --------------------------------------------------

export async function updateJobCardStatus(
  id: string,
  input: UpdateJobCardStatusInput,
  userId: string
) {
  const jobCard = await getJobCard(id);

  const previousStatus = jobCard.status;
  const nextStatus = input.status;

  const allowedTransitions: Record<
    JobCardStatus,
    JobCardStatus[]
  > = {
    Open: ["In Progress"],
    "In Progress": ["On Hold", "Completed"],
    "On Hold": ["In Progress"],
    Completed: [],
  };

  if (!allowedTransitions[previousStatus].includes(nextStatus)) {
    throw new AppError(
      `Cannot change job card status from ${previousStatus} to ${nextStatus}`,
      400,
      "INVALID_JOB_CARD_STATUS_TRANSITION"
    );
  }

  if (
    nextStatus === "Completed" &&
    !input.completionNotes?.trim() &&
    !jobCard.workPerformed?.trim()
  ) {
    throw new AppError(
      "Add work performed details or completion notes before completing the job",
      400,
      "COMPLETION_DETAILS_REQUIRED"
    );
  }

  const now = new Date();

  jobCard.status = nextStatus;

  jobCard.progressLogs.push({
    status: nextStatus,
    note: input.note,
    updatedBy: new Types.ObjectId(userId),
    createdAt: now,
  });

  if (nextStatus === "In Progress" && !jobCard.startedAt) {
    jobCard.startedAt = now;
  }

  if (input.completionNotes) {
    jobCard.completionNotes = input.completionNotes;
  }

  if (nextStatus === "Completed") {
    jobCard.completedAt = now;
  }

  jobCard.updatedBy = new Types.ObjectId(userId);

  await jobCard.save();

  const booking = await Booking.findOne({
    _id: jobCard.bookingId,
    isDeleted: false,
  });

  if (!booking) {
    throw new AppError(
      "Related booking not found",
      404,
      "BOOKING_NOT_FOUND"
    );
  }

  if (nextStatus === "In Progress") {
    booking.status = "In Progress";
  }

  if (nextStatus === "Completed") {
    booking.status = "Completed";
  }

  booking.updatedBy = new Types.ObjectId(userId);

  await booking.save();

  if (nextStatus === "Completed") {
    await refreshTechnicianAvailability(
      jobCard.technicianId
    );
  }

  return jobCard;
}

// --------------------------------------------------
// ASSIGN / REASSIGN TECHNICIAN
// --------------------------------------------------

export async function assignJobTechnician(
  id: string,
  input: AssignJobTechnicianInput,
  userId: string
) {
  const jobCard = await getJobCard(id);

  ensureEditable(jobCard);
  validateId(input.technicianId);

  const newTechnician = await getActiveTechnician(
    new Types.ObjectId(input.technicianId)
  );

  const booking = await Booking.findOne({
    _id: jobCard.bookingId,
    isDeleted: false,
  });

  if (!booking) {
    throw new AppError(
      "Related booking not found",
      404,
      "BOOKING_NOT_FOUND"
    );
  }

  if (jobCard.technicianId.equals(newTechnician._id)) {
    throw new AppError(
      "This technician is already assigned",
      400,
      "TECHNICIAN_ALREADY_ASSIGNED"
    );
  }

  await checkTechnicianSchedule(
    newTechnician._id,
    booking._id,
    booking.date,
    booking.time,
    booking.serviceId
  );

  const previousTechnicianId = jobCard.technicianId;

  jobCard.technicianId = newTechnician._id;
  jobCard.updatedBy = new Types.ObjectId(userId);

  jobCard.progressLogs.push({
    status: jobCard.status,
    note: `Technician reassigned to ${newTechnician.name}`,
    updatedBy: new Types.ObjectId(userId),
    createdAt: new Date(),
  });

  booking.technicianId = newTechnician._id;
  booking.updatedBy = new Types.ObjectId(userId);

  await jobCard.save();
  await booking.save();

  await refreshTechnicianAvailability(
    previousTechnicianId
  );

  newTechnician.availability = "On Job";
  newTechnician.updatedBy = new Types.ObjectId(userId);

  await newTechnician.save();

  return jobCard;
}

// --------------------------------------------------
// ADD JOB PROGRESS NOTE
// --------------------------------------------------

export async function addJobProgress(
  id: string,
  input: AddJobProgressInput,
  userId: string
) {
  const jobCard = await getJobCard(id);

  ensureEditable(jobCard);

  jobCard.progressLogs.push({
    status: jobCard.status,
    note: input.note,
    updatedBy: new Types.ObjectId(userId),
    createdAt: new Date(),
  });

  jobCard.updatedBy = new Types.ObjectId(userId);

  await jobCard.save();

  return jobCard;
}

// --------------------------------------------------
// SOFT DELETE JOB CARD
// --------------------------------------------------

export async function deleteJobCard(
  id: string,
  userId: string
) {
  const jobCard = await getJobCard(id);

  if (jobCard.status !== "Completed") {
    throw new AppError(
      "Only completed job cards can be archived",
      409,
      "JOB_CARD_DELETE_BLOCKED"
    );
  }

  jobCard.isDeleted = true;
  jobCard.deletedAt = new Date();
  jobCard.deletedBy = new Types.ObjectId(userId);
  jobCard.updatedBy = new Types.ObjectId(userId);

  await jobCard.save();

  await refreshTechnicianAvailability(
    jobCard.technicianId
  );

  return {
    id: String(jobCard._id),
    jobCardCode: jobCard.jobCardCode,
  };
}
