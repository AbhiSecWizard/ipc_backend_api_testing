export interface CreatePurchaseItemInput {
  product: string;
  quantity: number;
  unitCost: number;
  gstRate?: number;
  discountAmount?: number;
}

export interface CreatePurchaseInput {
  supplier: string;
  items: CreatePurchaseItemInput[];
  orderDate?: string;
  expectedDeliveryDate?: string;
  notes?: string;
}

export interface UpdatePurchaseInput {
  supplier?: string;
  items?: CreatePurchaseItemInput[];
  orderDate?: string;
  expectedDeliveryDate?: string | null;
  notes?: string;
}

export interface ReceivePurchaseItemInput {
  itemId: string;
  quantity: number;
}

export interface ReceivePurchaseInput {
  items: ReceivePurchaseItemInput[];
  notes?: string;
}

export interface PurchaseListQuery {
  page: number;
  limit: number;
  search?: string;
  supplier?: string;
  status?:
    | "draft"
    | "ordered"
    | "partially_received"
    | "received"
    | "cancelled";
  from?: string;
  to?: string;
  sortBy: "orderDate" | "createdAt" | "totalAmount";
  sortOrder: "asc" | "desc";
}