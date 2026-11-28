export type InventoryMovementType =
  | "stock_in"
  | "stock_out"
  | "adjustment";

export type InventoryReferenceType =
  | "purchase"
  | "job_card"
  | "manual"
  | "other";

export interface StockMovementInput {
  product: string;
  quantity: number;
  reason: string;
  referenceType?: InventoryReferenceType;
  referenceId?: string;
}

export interface StockAdjustmentInput {
  product: string;
  newQuantity: number;
  reason: string;
}

export interface InventoryListQuery {
  page: number;
  limit: number;
  search?: string;
  stockStatus?: "low_stock" | "in_stock" | "out_of_stock";
  sortBy: "quantityAvailable" | "createdAt" | "updatedAt";
  sortOrder: "asc" | "desc";
}

export interface InventoryMovementQuery {
  page: number;
  limit: number;
  product?: string;
  type?: InventoryMovementType;
  from?: string;
  to?: string;
  sortOrder: "asc" | "desc";
}