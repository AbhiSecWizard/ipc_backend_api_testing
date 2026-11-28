import { randomBytes } from "node:crypto";
import mongoose, {
  Types,
  type FilterQuery,
  type HydratedDocument
} from "mongoose";

import {
  Complaint,
  type IComplaint,
  type ComplaintStatus,
  type ComplaintTimelineKind
} from "../../database/models/complaint.model.js";

import { Customer } from "../../database/models/customer.model.js";
import { Booking } from "../../database/models/booking.model.js";
import { Employee } from "../../database/models/employee.model.js";

import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateComplaintInput,
  UpdateComplaintInput,
  UpdateComplaintStatusInput,
  AssignComplaintInput,
  AddComplaintTimelineInput,
  ComplaintQuery
} from "./complaint.types.js";

function generateComplaintCode(): string {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const random = randomBytes(3)
    .toString("hex")
    .toUpperCase();

  return `CMP-${date}-${random}`;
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

function ensureComplaint(
  complaint: HydratedDocument<IComplaint> | null
): asserts complaint is HydratedDocument<IComplaint> {
  if (!complaint) {
    throw new AppError(
      "Complaint not found",
      404,
      "COMPLAINT_NOT_FOUND"
    );
  }
}

async function getComplaint(id: string) {
  validateId(id);

  const complaint = await Complaint.findOne({
    _id: id,
    isDeleted: false
  });

  ensureComplaint(complaint);

  return complaint;
}

async function validateCustomer(customerId: string) {
  const customer = await Customer.findOne({
    _id: customerId,
    status: "active"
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

async function validateBooking(
  bookingId: string,
  customerId: string
) {
  const booking = await Booking.findOne({
    _id: bookingId,
    customerId,
    isDeleted: false
  });

  if (!booking) {
    throw new AppError(
      "Booking does not belong to the selected customer",
      400,
      "INVALID_COMPLAINT_BOOKING"
    );
  }

  return booking;
}

async function validateEmployee(employeeId: string) {
  const employee = await Employee.findOne({
    _id: employeeId,
    status: "Active",
    isDeleted: false
  });

  if (!employee) {
    throw new AppError(
      "Assigned employee not found or inactive",
      404,
      "EMPLOYEE_NOT_FOUND"
    );
  }

  return employee;
}

function addTimelineEntry(
  complaint: IComplaint,
  userId: string,
  userName: string,
  text: string,
  kind: ComplaintTimelineKind
) {
  complaint.timeline.push({
    text,
    kind,
    by: new Types.ObjectId(userId),
    byName: userName,
    date: new Date().toISOString().slice(0, 10),
    createdAt: new Date()
  });
}

// --------------------------------------------------
// CREATE COMPLAINT
// --------------------------------------------------

export async function createComplaint(
  input: CreateComplaintInput,
  userId: string,
  userName: string
) {
  await validateCustomer(input.customerId);

  if (input.bookingId) {
    await validateBooking(
      input.bookingId,
      input.customerId
    );
  }

  let assignedEmployee = null;

  if (input.assignedTo) {
    assignedEmployee = await validateEmployee(
      input.assignedTo
    );
  }

  const complaint = await Complaint.create({
    complaintCode: generateComplaintCode(),

    customerId: new Types.ObjectId(input.customerId),

    bookingId: input.bookingId
      ? new Types.ObjectId(input.bookingId)
      : null,

    assignedTo: assignedEmployee?._id ?? null,

    subject: input.subject,
    category: input.category,
    description: input.description,
    date: input.date,

    images: input.images ?? [],

    priority: input.priority ?? "Medium",
    status: input.status ?? "Open",

    resolution: "",

    timeline: [],

    createdBy: new Types.ObjectId(userId)
  });

  addTimelineEntry(
    complaint,
    userId,
    userName,
    "Complaint registered.",
    "status"
  );

  if (assignedEmployee) {
    addTimelineEntry(
      complaint,
      userId,
      userName,
      `Assigned to ${assignedEmployee.name}`,
      "internal"
    );
  }

  await complaint.save();

  return complaint;
}

// --------------------------------------------------
// LIST COMPLAINTS
// --------------------------------------------------

export async function listComplaints(
  query: ComplaintQuery
) {
  const filter: FilterQuery<IComplaint> = {
    isDeleted: false
  };

  if (query.status) filter.status = query.status;

  if (query.priority) filter.priority = query.priority;

  if (query.category) filter.category = query.category;

  if (query.customerId) {
    filter.customerId = new Types.ObjectId(
      query.customerId
    );
  }

  if (query.assignedTo) {
    filter.assignedTo = new Types.ObjectId(
      query.assignedTo
    );
  }

  if (query.from || query.to) {
    const dateFilter: Record<string, string> = {};

    if (query.from) dateFilter.$gte = query.from;
    if (query.to) dateFilter.$lte = query.to;

    filter.date = dateFilter;
  }

  if (query.search) {
    const regex = new RegExp(
      escapeRegex(query.search),
      "i"
    );

    filter.$or = [
      { complaintCode: regex },
      { subject: regex },
      { description: regex },
      { category: regex }
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const sort: Record<string, 1 | -1> = {
    [query.sortBy === "date" ? "createdAt" : query.sortBy]:
      query.sortOrder === "asc" ? 1 : -1
  };

  const [complaints, total, statusCounts] =
    await Promise.all([
      Complaint.find(filter)
        .populate("customerId", "name phone customerCode")
        .populate("bookingId", "bookingCode date time")
        .populate("assignedTo", "employeeCode name mobile designation")
        .sort(sort)
        .skip(skip)
        .limit(query.limit)
        .lean(),

      Complaint.countDocuments(filter),

      Complaint.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ])
    ]);

  const stats = {
    Open: 0,
    "In Progress": 0,
    Resolved: 0,
    Closed: 0
  };

  for (const item of statusCounts) {
    if (item._id in stats) {
      stats[item._id as ComplaintStatus] = item.count;
    }
  }

  return {
    complaints,
    stats,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

// --------------------------------------------------
// GET COMPLAINT DETAILS
// --------------------------------------------------

export async function getComplaintById(id: string) {
  validateId(id);

  const complaint = await Complaint.findOne({
    _id: id,
    isDeleted: false
  })
    .populate("customerId")
    .populate("bookingId")
    .populate("assignedTo", "employeeCode name mobile designation")
    .populate("timeline.by", "name email");

  ensureComplaint(complaint);

  return complaint;
}

// --------------------------------------------------
// UPDATE COMPLAINT DETAILS
// --------------------------------------------------

export async function updateComplaint(
  id: string,
  input: UpdateComplaintInput,
  userId: string
) {
  const complaint = await getComplaint(id);

  if (
    complaint.status === "Closed" &&
    Object.keys(input).some((key) => key !== "resolution")
  ) {
    throw new AppError(
      "Closed complaints cannot be edited",
      409,
      "COMPLAINT_CLOSED"
    );
  }

  if (input.resolution !== undefined) {
    complaint.resolution = input.resolution;
  }

  if (input.subject !== undefined) {
    complaint.subject = input.subject;
  }

  if (input.category !== undefined) {
    complaint.category = input.category;
  }

  if (input.description !== undefined) {
    complaint.description = input.description;
  }

  if (input.images !== undefined) {
    complaint.images = input.images;
  }

  if (input.priority !== undefined) {
    complaint.priority = input.priority;
  }

  complaint.updatedBy = new Types.ObjectId(userId);

  await complaint.save();

  return complaint;
}

// --------------------------------------------------
// UPDATE COMPLAINT STATUS
// --------------------------------------------------

export async function updateComplaintStatus(
  id: string,
  input: UpdateComplaintStatusInput,
  userId: string,
  userName: string
) {
  const complaint = await getComplaint(id);

  const previousStatus = complaint.status;
  const nextStatus = input.status;

  const transitions: Record<
    ComplaintStatus,
    ComplaintStatus[]
  > = {
    Open: ["In Progress", "Closed"],
    "In Progress": ["Resolved", "Closed"],
    Resolved: ["Closed", "Open"],
    Closed: ["Open"]
  };

  if (!transitions[previousStatus].includes(nextStatus)) {
    throw new AppError(
      `Cannot change complaint status from ${previousStatus} to ${nextStatus}`,
      400,
      "INVALID_COMPLAINT_STATUS_TRANSITION"
    );
  }

  if (nextStatus === "Resolved" && !complaint.resolution?.trim()) {
    throw new AppError(
      "Add a resolution note before resolving the complaint",
      400,
      "COMPLAINT_RESOLUTION_REQUIRED"
    );
  }

  complaint.status = nextStatus;

  addTimelineEntry(
    complaint,
    userId,
    userName,
    input.note?.trim() || `Status changed to ${nextStatus}`,
    "status"
  );

  complaint.updatedBy = new Types.ObjectId(userId);

  await complaint.save();

  return complaint;
}

// --------------------------------------------------
// ASSIGN / REASSIGN EMPLOYEE
// --------------------------------------------------

export async function assignComplaint(
  id: string,
  input: AssignComplaintInput,
  userId: string,
  userName: string
) {
  const complaint = await getComplaint(id);

  if (complaint.status === "Closed") {
    throw new AppError(
      "Closed complaints cannot be reassigned",
      409,
      "COMPLAINT_CLOSED"
    );
  }

  if (input.assignedTo) {
    const employee = await validateEmployee(
      input.assignedTo
    );

    complaint.assignedTo = employee._id;

    addTimelineEntry(
      complaint,
      userId,
      userName,
      `Assigned to ${employee.name}`,
      "internal"
    );
  } else {
    complaint.assignedTo = null;

    addTimelineEntry(
      complaint,
      userId,
      userName,
      "Complaint assignment removed",
      "internal"
    );
  }

  complaint.updatedBy = new Types.ObjectId(userId);

  await complaint.save();

  return complaint;
}

// --------------------------------------------------
// ADD TIMELINE ENTRY
// --------------------------------------------------

export async function addComplaintTimeline(
  id: string,
  input: AddComplaintTimelineInput,
  userId: string,
  userName: string
) {
  const complaint = await getComplaint(id);

  if (complaint.status === "Closed") {
    throw new AppError(
      "Closed complaints cannot receive new timeline entries",
      409,
      "COMPLAINT_CLOSED"
    );
  }

  addTimelineEntry(
    complaint,
    userId,
    userName,
    input.text,
    input.kind
  );

  if (input.kind === "resolution") {
    complaint.resolution = input.text;
  }

  complaint.updatedBy = new Types.ObjectId(userId);

  await complaint.save();

  return complaint;
}

// --------------------------------------------------
// CUSTOMER COMPLAINT HISTORY
// --------------------------------------------------

export async function getCustomerComplaintHistory(
  customerId: string,
  page: number,
  limit: number
) {
  validateId(customerId);

  const customer = await Customer.findOne({
    _id: customerId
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
    isDeleted: false
  };

  const skip = (page - 1) * limit;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate("assignedTo", "name employeeCode")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Complaint.countDocuments(filter)
  ]);

  return {
    complaints,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

// --------------------------------------------------
// ARCHIVE COMPLAINT
// --------------------------------------------------

export async function archiveComplaint(
  id: string,
  userId: string
) {
  const complaint = await getComplaint(id);

  if (
    complaint.status === "Open" ||
    complaint.status === "In Progress"
  ) {
    throw new AppError(
      "Open or in-progress complaints cannot be archived",
      409,
      "ACTIVE_COMPLAINT_ARCHIVE_BLOCKED"
    );
  }

  complaint.isDeleted = true;
  complaint.deletedAt = new Date();
  complaint.deletedBy = new Types.ObjectId(userId);
  complaint.updatedBy = new Types.ObjectId(userId);

  await complaint.save();

  return {
    id: String(complaint._id),
    complaintCode: complaint.complaintCode
  };
}
