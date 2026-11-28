export type InvoiceItemType = "service" | "product" | "other";

export type InvoiceStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "overdue"
  | "cancelled";

export interface InvoiceItemInput {
  itemType: InvoiceItemType;
  referenceId?: string;
  description: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discountAmount?: number;
  taxRate?: number;
}

export interface CreateInvoiceInput {
  customer: string;
  booking?: string;
  items: InvoiceItemInput[];
  invoiceDate?: string;
  dueDate: string;
  notes?: string;
  termsAndConditions?: string;
}

export interface UpdateInvoiceInput {
  items?: InvoiceItemInput[];
  invoiceDate?: string;
  dueDate?: string;
  notes?: string;
  termsAndConditions?: string;
}

export interface InvoiceListQuery {
  page: number;
  limit: number;
  search?: string;
  customer?: string;
  booking?: string;
  status?: InvoiceStatus;
  from?: string;
  to?: string;
  sortBy: "invoiceDate" | "dueDate" | "totalAmount" | "createdAt";
  sortOrder: "asc" | "desc";
}

export interface CancelInvoiceInput {
  reason: string;
}