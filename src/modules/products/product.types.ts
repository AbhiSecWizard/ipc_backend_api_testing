
export type ProductStatus = "active" | "inactive" | "archived";

export interface CreateProductInput {
  name: string;
  sku?: string;
  brand?: string;
  description?: string;
  productType: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate?: number;
  minimumStockLevel?: number;
}

export interface UpdateProductInput {
  name?: string;
  sku?: string;
  brand?: string;
  description?: string;
  productType?: string;
  unit?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  gstRate?: number;
  minimumStockLevel?: number;
}

export interface ProductListQuery {
  page: number;
  limit: number;
  search?: string;
  status?: ProductStatus;
  productType?: string;
  sortBy: "name" | "createdAt" | "sellingPrice";
  sortOrder: "asc" | "desc";
}
