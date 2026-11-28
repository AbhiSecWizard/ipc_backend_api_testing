
import type {
  JobCardStatus,
  JobCardPriority
} from "../../database/models/job-card.model.js";

export interface CreateJobCardInput {
  bookingId: string;
  priority?: JobCardPriority;
  issueDescription?: string;
  workDescription?: string;
  internalNotes?: string;
}

export interface UpdateJobCardInput {
  priority?: JobCardPriority;
  issueDescription?: string;
  diagnosis?: string;
  workDescription?: string;
  workPerformed?: string;
  internalNotes?: string;
}

export interface UpdateJobCardStatusInput {
  status: JobCardStatus;
  note: string;
  completionNotes?: string;
}

export interface AssignJobTechnicianInput {
  technicianId: string;
}

export interface AddJobProgressInput {
  note: string;
}

export interface JobCardQuery {
  page: number;
  limit: number;

  search?: string;
  status?: JobCardStatus;
  priority?: JobCardPriority;

  technicianId?: string;
  customerId?: string;
  bookingId?: string;

  from?: string;
  to?: string;

  sortBy: "createdAt" | "updatedAt" | "jobCardCode";
  sortOrder: "asc" | "desc";
}
