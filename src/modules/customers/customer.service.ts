import { randomUUID } from "node:crypto";
import mongoose, { type FilterQuery } from "mongoose";

import { Customer, type ICustomer } from "../../database/models/customer.model.js";
import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateCustomerInput,
  UpdateCustomerInput,
  CustomerListQuery
} from "./customer.types.js";

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");

  // Normalize Indian 10-digit numbers to country-code format.
  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

function normalizeEmail(email?: string): string | undefined {
  const normalized = email?.trim().toLowerCase();

  return normalized || undefined;
}

function createCustomerCode(): string {
  return `CUS-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function ensureValidId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(
      "Invalid customer ID",
      400,
      "INVALID_CUSTOMER_ID"
    );
  }
}

function ensureCustomerExists(
  customer: ICustomer | null
): asserts customer is ICustomer {
  if (!customer) {
    throw new AppError(
      "Customer not found",
      404,
      "CUSTOMER_NOT_FOUND"
    );
  }
}

export async function createCustomer(
  input: CreateCustomerInput,
  userId: string
) {
  const normalizedPhone = normalizePhone(input.phone);
  const normalizedEmail = normalizeEmail(input.email);

  const duplicateConditions: FilterQuery<ICustomer>[] = [
    { normalizedPhone }
  ];

  if (normalizedEmail) {
    duplicateConditions.push({ normalizedEmail });
  }

  const existingCustomer = await Customer.findOne({
    $or: duplicateConditions,
    status: { $ne: "archived" }
  });

  if (existingCustomer) {
    throw new AppError(
      "A customer with this phone number or email already exists",
      409,
      "CUSTOMER_ALREADY_EXISTS"
    );
  }

  try {
    const customer = await Customer.create({
      customerCode: createCustomerCode(),
      name: input.name,
      customerType: input.customerType,
      phone: input.phone,
      normalizedPhone,
      email: normalizedEmail,
      normalizedEmail,
      address: input.address,
      gstin: input.gstin || undefined,
      notes: input.notes,
      status: "active",
      createdBy: new mongoose.Types.ObjectId(userId)
    });

    return customer;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(
        "Customer phone number or email already exists",
        409,
        "CUSTOMER_DUPLICATE"
      );
    }

    throw error;
  }
}

export async function listCustomers(
  query: CustomerListQuery
): Promise<{
  customers: ICustomer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const {
    page,
    limit,
    search,
    status,
    customerType,
    sortBy,
    sortOrder
  } = query;

  const filter: FilterQuery<ICustomer> = {};

  if (status) {
    filter.status = status;
  } else {
    filter.status = { $ne: "archived" };
  }

  if (customerType) {
    filter.customerType = customerType;
  }

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");

    filter.$or = [
      { name: searchRegex },
      { customerCode: searchRegex },
      { phone: searchRegex },
      { email: searchRegex }
    ];
  }

  const skip = (page - 1) * limit;

  const sort: Record<string, 1 | -1> = {
    [sortBy]: sortOrder === "asc" ? 1 : -1
  };

  const [customers, total] = await Promise.all([
    Customer.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Customer.countDocuments(filter)
  ]);

  return {
    customers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getCustomerById(id: string): Promise<ICustomer> {
  ensureValidId(id);

  const customer = await Customer.findById(id).lean();

  ensureCustomerExists(customer);

  return customer;
}

export async function updateCustomer(
  id: string,
  input: UpdateCustomerInput,
  userId: string
) {
  ensureValidId(id);

  const customer = await Customer.findById(id);

  ensureCustomerExists(customer);

  if (customer.status === "archived") {
    throw new AppError(
      "Archived customers cannot be updated",
      400,
      "CUSTOMER_ARCHIVED"
    );
  }

  const update: Record<string, unknown> = {
    updatedBy: new mongoose.Types.ObjectId(userId)
  };

  if (input.name !== undefined) {
    update.name = input.name;
  }

  if (input.customerType !== undefined) {
    update.customerType = input.customerType;
  }

  if (input.phone !== undefined) {
    update.phone = input.phone;
    update.normalizedPhone = normalizePhone(input.phone);
  }

  if (input.email !== undefined) {
    const normalizedEmail = normalizeEmail(input.email);

    update.email = normalizedEmail;
    update.normalizedEmail = normalizedEmail;
  }

  if (input.gstin !== undefined) {
    update.gstin = input.gstin || undefined;
  }

  if (input.notes !== undefined) {
    update.notes = input.notes;
  }

  if (input.address !== undefined) {
    update.address = {
      ...customer.address,
      ...input.address
    };
  }

  const duplicateConditions: FilterQuery<ICustomer>[] = [];

  if (update.normalizedPhone) {
    duplicateConditions.push({
      normalizedPhone: update.normalizedPhone as string
    });
  }

  if (update.normalizedEmail) {
    duplicateConditions.push({
      normalizedEmail: update.normalizedEmail as string
    });
  }

  if (duplicateConditions.length > 0) {
    const duplicate = await Customer.findOne({
      _id: { $ne: customer._id },
      $or: duplicateConditions,
      status: { $ne: "archived" }
    });

    if (duplicate) {
      throw new AppError(
        "Another customer already uses this phone number or email",
        409,
        "CUSTOMER_ALREADY_EXISTS"
      );
    }
  }

  try {
    const updatedCustomer = await Customer.findByIdAndUpdate(
      id,
      { $set: update },
      {
        new: true,
        runValidators: true
      }
    );

    ensureCustomerExists(updatedCustomer);

    return updatedCustomer;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(
        "Customer phone number or email already exists",
        409,
        "CUSTOMER_DUPLICATE"
      );
    }

    throw error;
  }
}

export async function updateCustomerStatus(
  id: string,
  status: "active" | "inactive" | "archived",
  userId: string
) {
  ensureValidId(id);

  const customer = await Customer.findByIdAndUpdate(
    id,
    {
      $set: {
        status,
        updatedBy: new mongoose.Types.ObjectId(userId)
      }
    },
    {
      new: true,
      runValidators: true
    }
  );

  ensureCustomerExists(customer);

  return customer;
}

export async function archiveCustomer(
  id: string,
  userId: string
) {
  return updateCustomerStatus(id, "archived", userId);
}

export async function getCustomerBookings(
  customerId: string,
  page: number,
  limit: number
) {
  ensureValidId(customerId);

  const customer = await Customer.findById(customerId).select("_id");

  ensureCustomerExists(customer);

  const collection = mongoose.connection.collection("bookings");

  const filter = {
    customerId: customer._id
  };

  const skip = (page - 1) * limit;

  const [bookings, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    collection.countDocuments(filter)
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}
