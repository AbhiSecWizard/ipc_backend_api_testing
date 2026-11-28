import type { BookingStatus } from
  "../../database/models/booking.model.js";

export interface CreateBookingInput {
  customerId: string;
  serviceId: string;

  date: string;
  time: string;
  address: string;

  discount?: number;
  notes?: string;
}

export interface UpdateBookingInput {
  customerId?: string;
  serviceId?: string;

  date?: string;
  time?: string;
  address?: string;

  discount?: number;
  notes?: string;
}

export interface UpdateBookingStatusInput {
  status: BookingStatus;
}

export interface BookingQuery {
  page: number;
  limit: number;

  search?: string;
  status?: BookingStatus;
  serviceId?: string;
  technicianId?: string;

  from?: string;
  to?: string;

  sortBy?: "date" | "createdAt";
  sortOrder?: "asc" | "desc";
}