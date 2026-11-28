
export interface CreateFeedbackInput {
  customerId: string;
  serviceId: string;
  bookingId?: string;

  rating: number;
  comment: string;
  date: string;
}

export interface UpdateFeedbackInput {
  customerId?: string;
  serviceId?: string;
  bookingId?: string | null;

  rating?: number;
  comment?: string;
  date?: string;
}

export interface FeedbackQuery {
  page: number;
  limit: number;

  search?: string;

  rating?: number;
  serviceId?: string;
  customerId?: string;

  from?: string;
  to?: string;

  sortBy: "date" | "createdAt";
  sortOrder: "asc" | "desc";
}
