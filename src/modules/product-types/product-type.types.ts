
export type ProductTypeStatus =
  | "active"
  | "inactive"
  | "archived";

export interface CreateProductTypeInput {
  name: string;
  description?: string;
  parent?: string | null;
}

export interface UpdateProductTypeInput {
  name?: string;
  description?: string;
  parent?: string | null;
}

export interface ProductTypeListQuery {
  page: number;
  limit: number;
  search?: string;
  status?: ProductTypeStatus;
  parent?: string;
}
