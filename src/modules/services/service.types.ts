import type { Types } from "mongoose";

export type ServiceType =
  | "Residential"
  | "Commercial"
  | "Both";

export type ServiceStatus =
  | "Active"
  | "Inactive";

export interface CreateServiceInput {
  name: string;
  categoryId: string;
  description?: string;
  price: number;
  durationMinutes: number;
  serviceType: ServiceType;
  productIds?: string[];
  status?: ServiceStatus;
}

export interface UpdateServiceInput {
  name?: string;
  categoryId?: string;
  description?: string;
  price?: number;
  durationMinutes?: number;
  serviceType?: ServiceType;
  productIds?: string[];
  status?: ServiceStatus;
}

export interface ServiceQuery {
  page: number;
  limit: number;
  search?: string;
  categoryId?: string;
  serviceType?: ServiceType;
  status?: ServiceStatus;
}

export interface ServiceActor {
  userId?: Types.ObjectId | string;
}