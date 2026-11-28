import { z } from "zod";
import {
  EMPLOYEE_GENDERS,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  TECHNICIAN_AVAILABILITIES
} from "../../database/models/employee.model.js";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ID");
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").refine((value) => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Invalid calendar date");
const phoneSchema = z.string().trim().min(7).max(20).regex(/^[+\d\s()\-]+$/, "Invalid phone number");

export const createTechnicianSchema = z.object({
  name: z.string().trim().min(2).max(150),
  photo: z.string().trim().url().max(2048).optional(),
  gender: z.enum(EMPLOYEE_GENDERS),
  mobile: phoneSchema,
  email: z.string().trim().email().max(254),
  address: z.string().trim().min(5).max(1000),
  emergencyContact: z.string().trim().max(100).optional(),
  department: z.string().trim().min(2).max(100),
  designation: z.string().trim().min(2).max(100),
  joiningDate: dateSchema,
  dob: dateSchema.optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).default("Full-time"),
  salary: z.number().min(0).max(100000000).default(0)
}).strict();

export const updateTechnicianSchema = createTechnicianSchema.partial().extend({
  status: z.enum(EMPLOYEE_STATUSES).optional()
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field must be provided");

export const updateTechnicianAvailabilitySchema = z.object({
  availability: z.enum(TECHNICIAN_AVAILABILITIES)
}).strict();

export const technicianListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  availability: z.enum(TECHNICIAN_AVAILABILITIES).optional(),
  status: z.enum(EMPLOYEE_STATUSES).optional(),
  department: z.string().trim().max(100).optional(),
  sortBy: z.enum(["createdAt", "name", "employeeCode", "joiningDate"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc")
}).strict();

export const assignBookingSchema = z.object({ bookingId: objectIdSchema }).strict();
export const technicianIdParamSchema = z.object({ id: objectIdSchema }).strict();
export const bookingIdParamSchema = z.object({ bookingId: objectIdSchema }).strict();
