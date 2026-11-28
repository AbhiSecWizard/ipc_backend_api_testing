import type {
  EmployeeGender,
  EmployeeStatus,
  EmploymentType,
  TechnicianAvailability
} from "../../database/models/employee.model.js";

export interface CreateTechnicianInput {
  name: string;
  photo?: string;
  gender: EmployeeGender;
  mobile: string;
  email: string;
  address: string;
  emergencyContact?: string;
  department: string;
  designation: string;
  joiningDate: string;
  dob?: string;
  employmentType?: EmploymentType;
  salary?: number;
}

export type UpdateTechnicianInput = Partial<CreateTechnicianInput> & {
  status?: EmployeeStatus;
};

export interface TechnicianQuery {
  page: number;
  limit: number;
  search?: string;
  availability?: TechnicianAvailability;
  status?: EmployeeStatus;
  department?: string;
  sortBy: "createdAt" | "name" | "employeeCode" | "joiningDate";
  sortOrder: "asc" | "desc";
}

export interface AssignBookingInput {
  bookingId: string;
}
