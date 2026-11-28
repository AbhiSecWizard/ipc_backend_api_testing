
import type {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  ComplaintTimelineKind
} from "../../database/models/complaint.model.js";

export interface CreateComplaintInput {
  customerId: string;
  bookingId?: string;

  subject: string;
  category: ComplaintCategory;
  description: string;
  date: string;

  images?: string[];

  priority?: ComplaintPriority;
  status?: ComplaintStatus;

  assignedTo?: string;
}

export interface UpdateComplaintInput {
  subject?: string;
  category?: ComplaintCategory;
  description?: string;
  images?: string[];
  priority?: ComplaintPriority;
  resolution?: string;
}

export interface UpdateComplaintStatusInput {
  status: ComplaintStatus;
  note?: string;
}

export interface AssignComplaintInput {
  assignedTo: string | null;
}

export interface AddComplaintTimelineInput {
  text: string;
  kind: ComplaintTimelineKind;
}

export interface ComplaintQuery {
  page: number;
  limit: number;

  search?: string;

  status?: ComplaintStatus;
  priority?: ComplaintPriority;
  category?: ComplaintCategory;

  customerId?: string;
  assignedTo?: string;

  from?: string;
  to?: string;

  sortBy: "date" | "createdAt" | "updatedAt";
  sortOrder: "asc" | "desc";
}
