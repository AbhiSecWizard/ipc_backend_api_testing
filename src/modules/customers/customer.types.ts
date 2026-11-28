
import type {
  CustomerStatus,
  CustomerType,
  CustomerAddress
} from "../../database/models/customer.model.js";

export interface CreateCustomerInput {
  name: string;
  customerType: CustomerType;
  phone: string;
  email?: string;
  address: CustomerAddress;
  gstin?: string;
  notes?: string;
}

export interface UpdateCustomerInput {
  name?: string;
  customerType?: CustomerType;
  phone?: string;
  email?: string;
  address?: Partial<CustomerAddress>;
  gstin?: string;
  notes?: string;
}

export interface CustomerListQuery {
  page: number;
  limit: number;
  search?: string;
  status?: CustomerStatus;
  customerType?: CustomerType;
  sortBy: "createdAt" | "name" | "customerCode";
  sortOrder: "asc" | "desc";
}

export interface UpdateCustomerStatusInput {
  status: CustomerStatus;
}
