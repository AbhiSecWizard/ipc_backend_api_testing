import { randomBytes } from "node:crypto";
import { Types } from "mongoose";

import { Supplier } from "../../database/models/supplier.model.js";
import { Purchase } from "../../database/models/purchase.model.js";
import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateSupplierInput,
  SupplierListQuery,
  UpdateSupplierInput,
} from "./supplier.types.js";

function createSupplierCode() {
  return `SUP-${randomBytes(4).toString("hex").toUpperCase()}`;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function createSupplier(
  input: CreateSupplierInput,
  userId: string
) {
  const supplier = await Supplier.create({
    ...input,
    supplierCode: createSupplierCode(),
    createdBy: new Types.ObjectId(userId),
  });

  return supplier;
}

export async function getSuppliers(query: SupplierListQuery) {
  const {
    page,
    limit,
    search,
    status,
    sortBy,
    sortOrder,
  } = query;

  const filter: Record<string, unknown> = {
    status: status ?? { $ne: "archived" },
  };

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");

    filter.$or = [
      { supplierCode: regex },
      { name: regex },
      { companyName: regex },
      { contactPerson: regex },
      { phone: regex },
      { email: regex },
      { gstin: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const direction = sortOrder === "asc" ? 1 : -1;

  const [data, total] = await Promise.all([
    Supplier.find(filter)
      .sort({ [sortBy]: direction })
      .skip(skip)
      .limit(limit)
      .lean(),

    Supplier.countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getSupplierById(id: string) {
  const supplier = await Supplier.findById(id).lean();

  if (!supplier) {
    throw new AppError("Supplier not found", 404, "SUPPLIER_NOT_FOUND");
  }

  return supplier;
}

export async function updateSupplier(
  id: string,
  input: UpdateSupplierInput,
  userId: string
) {
  const supplier = await Supplier.findById(id);

  if (!supplier) {
    throw new AppError("Supplier not found", 404, "SUPPLIER_NOT_FOUND");
  }

  if (supplier.status === "archived") {
    throw new AppError(
      "Archived suppliers cannot be updated",
      400,
      "SUPPLIER_ARCHIVED"
    );
  }

  Object.assign(supplier, input);
  supplier.updatedBy = new Types.ObjectId(userId);

  await supplier.save();

  return supplier;
}

export async function updateSupplierStatus(
  id: string,
  status: "active" | "inactive",
  userId: string
) {
  const supplier = await Supplier.findById(id);

  if (!supplier) {
    throw new AppError("Supplier not found", 404, "SUPPLIER_NOT_FOUND");
  }

  if (supplier.status === "archived") {
    throw new AppError(
      "Archived suppliers cannot be reactivated",
      400,
      "SUPPLIER_ARCHIVED"
    );
  }

  supplier.status = status;
  supplier.updatedBy = new Types.ObjectId(userId);

  await supplier.save();

  return supplier;
}

export async function archiveSupplier(
  id: string,
  userId: string
) {
  const supplier = await Supplier.findById(id);

  if (!supplier) {
    throw new AppError("Supplier not found", 404, "SUPPLIER_NOT_FOUND");
  }

  const pendingPurchase = await Purchase.exists({
    supplier: supplier._id,
    status: { $in: ["draft", "ordered", "partially_received"] },
  });

  if (pendingPurchase) {
    throw new AppError(
      "Supplier cannot be archived while pending purchases exist",
      400,
      "SUPPLIER_HAS_PENDING_PURCHASES"
    );
  }

  supplier.status = "archived";
  supplier.updatedBy = new Types.ObjectId(userId);

  await supplier.save();

  return supplier;
}

export async function getSupplierPurchases(
  supplierId: string,
  page: number,
  limit: number
) {
  const supplier = await Supplier.findById(supplierId).lean();

  if (!supplier) {
    throw new AppError("Supplier not found", 404, "SUPPLIER_NOT_FOUND");
  }

  const filter = { supplier: new Types.ObjectId(supplierId) };
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Purchase.find(filter)
      .populate("supplier", "supplierCode name companyName")
      .populate("items.product", "sku name unit")
      .sort({ orderDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Purchase.countDocuments(filter),
  ]);

  return {
    supplier,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}