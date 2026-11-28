export interface SupplierAddressInput {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface CreateSupplierInput {
  name: string;
  companyName?: string;
  contactPerson?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstin?: string;
  address?: SupplierAddressInput;
  paymentTerms?: string;
  notes?: string;
}

export type UpdateSupplierInput = Partial<CreateSupplierInput>;

export interface SupplierListQuery {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive" | "archived";
  sortBy: "name" | "createdAt" | "updatedAt";
  sortOrder: "asc" | "desc";
}