import { randomBytes } from "node:crypto";
import mongoose, { Types, type FilterQuery } from "mongoose";

import { Employee, type IEmployee, type TechnicianAvailability } from "../../database/models/employee.model.js";
import { Booking, type BookingStatus } from "../../database/models/booking.model.js";
import { Service } from "../../database/models/service.model.js";
import { AppError } from "../../shared/errors/app-error.js";

import type {
  AssignBookingInput,
  CreateTechnicianInput,
  TechnicianQuery,
  UpdateTechnicianInput
} from "./technicians.types.js";

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ["Pending", "Confirmed", "Assigned", "In Progress"];
const ACTIVE_JOB_CARD_STATUSES = ["Open", "In Progress", "On Hold"];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ensureValidId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid technician ID", 400, "INVALID_TECHNICIAN_ID");
  }
}

function ensureTechnician<T extends IEmployee>(employee: T | null): asserts employee is T {
  if (!employee || !employee.isTechnician || employee.isDeleted) {
    throw new AppError("Technician not found", 404, "TECHNICIAN_NOT_FOUND");
  }
}

function createEmployeeCode(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `EMP-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

async function assertNoActiveWork(technicianId: Types.ObjectId): Promise<void> {
  const [activeBookings, activeJobCards] = await Promise.all([
    Booking.countDocuments({
      technicianId,
      isDeleted: false,
      status: { $in: ACTIVE_BOOKING_STATUSES }
    }),
    mongoose.connection.collection("jobcards").countDocuments({
      technicianId,
      status: { $in: ACTIVE_JOB_CARD_STATUSES }
    })
  ]);

  if (activeBookings > 0 || activeJobCards > 0) {
    throw new AppError(
      `Technician has ${activeBookings} active booking(s) and ${activeJobCards} open job card(s). Reassign or complete the work first.`,
      409,
      "TECHNICIAN_HAS_ACTIVE_WORK"
    );
  }
}

async function refreshAvailability(technicianId: Types.ObjectId): Promise<void> {
  const employee = await Employee.findOne({ _id: technicianId, isTechnician: true, isDeleted: false });
  if (!employee || employee.availability === "Off Duty") return;

  const [activeBooking, activeJobCard] = await Promise.all([
    Booking.exists({ technicianId, isDeleted: false, status: { $in: ACTIVE_BOOKING_STATUSES } }),
    mongoose.connection.collection("jobcards").findOne({
      technicianId,
      status: { $in: ACTIVE_JOB_CARD_STATUSES }
    })
  ]);

  employee.availability = activeBooking || activeJobCard ? "On Job" : "Available";
  await employee.save();
}

export async function createTechnician(input: CreateTechnicianInput, userId: string) {
  const email = input.email.trim().toLowerCase();
  const mobile = input.mobile.trim();
  const duplicate = await Employee.findOne({
    isDeleted: false,
    $or: [{ email }, { mobile }]
  }).select("_id");

  if (duplicate) {
    throw new AppError("An employee already exists with this email or mobile number", 409, "EMPLOYEE_ALREADY_EXISTS");
  }

  try {
    return await Employee.create({
      ...input,
      email,
      mobile,
      employeeCode: createEmployeeCode(),
      employmentType: input.employmentType ?? "Full-time",
      salary: input.salary ?? 0,
      status: "Active",
      isTechnician: true,
      availability: "Available",
      createdBy: new Types.ObjectId(userId)
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Employee code, email or mobile number already exists", 409, "EMPLOYEE_DUPLICATE");
    }
    throw error;
  }
}

export async function listTechnicians(query: TechnicianQuery) {
  const filter: FilterQuery<IEmployee> = {
    isTechnician: true,
    isDeleted: false
  };

  if (query.status) filter.status = query.status;
  else filter.status = "Active";
  if (query.availability) filter.availability = query.availability;
  if (query.department) filter.department = new RegExp(`^${escapeRegex(query.department)}$`, "i");

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { employeeCode: regex },
      { name: regex },
      { mobile: regex },
      { email: regex },
      { designation: regex },
      { department: regex }
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sort: Record<string, 1 | -1> = { [query.sortBy]: query.sortOrder === "asc" ? 1 : -1 };

  const [technicians, total] = await Promise.all([
    Employee.find(filter).select("-createdBy -updatedBy -deletedBy").sort(sort).skip(skip).limit(query.limit).lean(),
    Employee.countDocuments(filter)
  ]);

  return {
    technicians,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

export async function getTechnicianById(id: string) {
  ensureValidId(id);
  const technician = await Employee.findOne({ _id: id, isTechnician: true, isDeleted: false })
    .select("-createdBy -updatedBy -deletedBy").lean();
  if (!technician) throw new AppError("Technician not found", 404, "TECHNICIAN_NOT_FOUND");
  return technician;
}

export async function updateTechnician(id: string, input: UpdateTechnicianInput, userId: string) {
  ensureValidId(id);
  const technician = await Employee.findOne({ _id: id, isTechnician: true, isDeleted: false });
  ensureTechnician(technician);

  if (input.status === "Inactive") {
    await assertNoActiveWork(technician._id);
    technician.availability = "Off Duty";
  }

  const nextEmail = input.email?.trim().toLowerCase();
  const nextMobile = input.mobile?.trim();
  if (nextEmail || nextMobile) {
    const duplicateOr: FilterQuery<IEmployee>[] = [];
    if (nextEmail) duplicateOr.push({ email: nextEmail });
    if (nextMobile) duplicateOr.push({ mobile: nextMobile });
    const duplicate = await Employee.findOne({
      _id: { $ne: technician._id },
      isDeleted: false,
      $or: duplicateOr
    }).select("_id");
    if (duplicate) throw new AppError("Another employee already uses this email or mobile number", 409, "EMPLOYEE_ALREADY_EXISTS");
  }

  Object.assign(technician, input);
  if (nextEmail) technician.email = nextEmail;
  if (nextMobile) technician.mobile = nextMobile;
  technician.updatedBy = new Types.ObjectId(userId);

  try {
    await technician.save();
    return technician;
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new AppError("Employee email or mobile number already exists", 409, "EMPLOYEE_DUPLICATE");
    throw error;
  }
}

export async function updateTechnicianAvailability(
  id: string,
  availability: TechnicianAvailability,
  userId: string
) {
  ensureValidId(id);
  const technician = await Employee.findOne({ _id: id, isTechnician: true, isDeleted: false });
  ensureTechnician(technician);

  if (technician.status !== "Active") {
    throw new AppError("Inactive technicians cannot change availability", 400, "TECHNICIAN_INACTIVE");
  }

  if (availability === "Available" || availability === "Off Duty") {
    await assertNoActiveWork(technician._id);
  }

  technician.availability = availability;
  technician.updatedBy = new Types.ObjectId(userId);
  await technician.save();
  return technician;
}

export async function assignBookingToTechnician(
  technicianId: string,
  input: AssignBookingInput,
  userId: string
) {
  ensureValidId(technicianId);
  ensureValidId(input.bookingId);

  const technician = await Employee.findOne({
    _id: technicianId,
    isTechnician: true,
    isDeleted: false,
    status: "Active"
  });
  ensureTechnician(technician);

  if (technician.availability === "Off Duty") {
    throw new AppError("Technician is off duty and cannot receive assignments", 409, "TECHNICIAN_OFF_DUTY");
  }

  const booking = await Booking.findOne({ _id: input.bookingId, isDeleted: false });
  if (!booking) throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
  if (["Completed", "Cancelled"].includes(booking.status)) {
    throw new AppError("Completed or cancelled bookings cannot be assigned", 400, "BOOKING_NOT_ASSIGNABLE");
  }

  const service = await Service.findById(booking.serviceId).select("durationMinutes").lean();
  const requestedStart = Number(booking.time.slice(0, 2)) * 60 + Number(booking.time.slice(3, 5));
  const requestedEnd = requestedStart + (service?.durationMinutes ?? 60);

  const otherBookings = await Booking.find({
    _id: { $ne: booking._id },
    technicianId: technician._id,
    date: booking.date,
    isDeleted: false,
    status: { $in: ACTIVE_BOOKING_STATUSES }
  }).select("time serviceId").lean();

  for (const other of otherBookings) {
    const otherService = await Service.findById(other.serviceId).select("durationMinutes").lean();
    const otherStart = Number(other.time.slice(0, 2)) * 60 + Number(other.time.slice(3, 5));
    const otherEnd = otherStart + (otherService?.durationMinutes ?? 60);
    if (requestedStart < otherEnd && otherStart < requestedEnd) {
      throw new AppError("Technician already has a booking during this time", 409, "TECHNICIAN_SCHEDULE_CONFLICT");
    }
  }

  const previousTechnicianId = booking.technicianId ? String(booking.technicianId) : null;
  booking.technicianId = technician._id;
  booking.status = "Assigned";
  booking.updatedBy = new Types.ObjectId(userId);
  await booking.save();

  technician.availability = "On Job";
  technician.updatedBy = new Types.ObjectId(userId);
  await technician.save();

  if (previousTechnicianId && previousTechnicianId !== technicianId) {
    await refreshAvailability(new Types.ObjectId(previousTechnicianId));
  }

  return booking;
}

export async function getTechnicianStats(id: string) {
  ensureValidId(id);
  const technician = await Employee.findOne({ _id: id, isTechnician: true, isDeleted: false }).select("_id");
  ensureTechnician(technician);

  const jobCards = mongoose.connection.collection("jobcards");
  const [jobAssigned, jobCompleted, recentJobCards] = await Promise.all([
    jobCards.countDocuments({ technicianId: technician._id }),
    jobCards.countDocuments({ technicianId: technician._id, status: "Completed" }),
    jobCards.find({ technicianId: technician._id }).sort({ createdAt: -1 }).limit(6).toArray()
  ]);

  let assigned = jobAssigned;
  let completed = jobCompleted;
  let recentJobs = recentJobCards;

  if (jobAssigned === 0) {
    const [bookingAssigned, bookingCompleted, bookings] = await Promise.all([
      Booking.countDocuments({ technicianId: technician._id, isDeleted: false }),
      Booking.countDocuments({ technicianId: technician._id, isDeleted: false, status: "Completed" }),
      Booking.find({ technicianId: technician._id, isDeleted: false })
        .sort({ date: -1, time: -1 }).limit(6)
        .populate("customerId", "name")
        .populate("serviceId", "name")
        .lean()
    ]);
    assigned = bookingAssigned;
    completed = bookingCompleted;
    recentJobs = bookings;
  }

  return {
    assigned,
    completed,
    completionRate: assigned > 0 ? Number(((completed / assigned) * 100).toFixed(1)) : 0,
    averageRating: null,
    recentJobs
  };
}

export async function deleteTechnician(id: string, userId: string) {
  ensureValidId(id);
  const technician = await Employee.findOne({ _id: id, isTechnician: true, isDeleted: false });
  ensureTechnician(technician);
  await assertNoActiveWork(technician._id);

  technician.isDeleted = true;
  technician.status = "Inactive";
  technician.availability = "Off Duty";
  technician.deletedAt = new Date();
  technician.deletedBy = new Types.ObjectId(userId);
  technician.updatedBy = new Types.ObjectId(userId);
  await technician.save();

  return { id: String(technician._id), employeeCode: technician.employeeCode };
}
