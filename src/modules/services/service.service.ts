
import { Types } from "mongoose";

import { Service } from "../../database/models/service.model.js";
import { ServiceCategory } from "../../database/models/service-category.model.js";
import { Product } from "../../database/models/product.model.js";
import { Booking } from "../../database/models/booking.model.js";
import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateServiceInput,
  UpdateServiceInput,
  ServiceQuery,
  ServiceActor,
} from "./service.types.js";

const serviceError = (
  message: string,
  statusCode: number
) => Object.assign(new Error(message), { statusCode });

const normalizeName = (name: string) =>
  name.trim().replace(/\s+/g, " ");

async function validateCategory(categoryId: string) {
  const category = await ServiceCategory.findOne({
    _id: categoryId,
    isDeleted: false,
    status: "Active",
  });

  if (!category) {
    throw serviceError(
      "Service category not found or inactive",
      400
    );
  }
}

async function validateProducts(productIds: string[]) {
  const uniqueIds = [...new Set(productIds)];

  if (!uniqueIds.length) return;

  const products = await Product.find({
    _id: { $in: uniqueIds },
    isDeleted: false,
    status: "Active",
  }).select("_id");

  if (products.length !== uniqueIds.length) {
    throw serviceError(
      "One or more products are invalid or inactive",
      400
    );
  }
}

export async function createService(
  input: CreateServiceInput,
  actor: ServiceActor
) {
  const name = normalizeName(input.name);

  await validateCategory(input.categoryId);

  await validateProducts(input.productIds ?? []);

  const existing = await Service.findOne({
    name,
    isDeleted: false,
  }).collation({
    locale: "en",
    strength: 2,
  });

  if (existing) {
    throw serviceError(
      "A service with this name already exists",
      409
    );
  }

  return Service.create({
    ...input,
    name,
    productIds: input.productIds ?? [],
    createdBy: actor.userId,
    updatedBy: actor.userId,
  });
}

export async function getServices(
  query: ServiceQuery
) {
  const {
    page,
    limit,
    search,
    categoryId,
    serviceType,
    status,
  } = query;

  const filter: Record<string, unknown> = {
    isDeleted: false,
  };

  if (categoryId) {
    filter.categoryId = categoryId;
  }

  if (serviceType) {
    filter.serviceType = serviceType;
  }

  if (status) {
    filter.status = status;
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Service.find(filter)
      .populate("categoryId", "name")
      .populate("productIds", "name sku")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Service.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getServiceById(id: string) {
  const service = await Service.findOne({
    _id: id,
    isDeleted: false,
  })
    .populate("categoryId", "name")
    .populate("productIds", "name sku");

  if (!service) {
    throw serviceError("Service not found", 404);
  }

  return service;
}

export async function updateService(
  id: string,
  input: UpdateServiceInput,
  actor: ServiceActor
) {
  const service = await Service.findOne({
    _id: id,
    isDeleted: false,
  });

  if (!service) {
    throw serviceError("Service not found", 404);
  }

  if (input.categoryId) {
    await validateCategory(input.categoryId);
  }

  if (input.productIds) {
    await validateProducts(input.productIds);
  }

  if (input.name) {
    const name = normalizeName(input.name);

    const duplicate = await Service.findOne({
      _id: { $ne: id },
      name,
      isDeleted: false,
    }).collation({
      locale: "en",
      strength: 2,
    });

    if (duplicate) {
      throw serviceError(
        "A service with this name already exists",
        409
      );
    }

    input.name = name;
  }

  Object.assign(service, input, {
    updatedBy: actor.userId,
  });

  await service.save();

  return service;
}

export async function deleteService(id: string) {
  const service = await Service.findOne({
    _id: id,
    isDeleted: false,
  });

  if (!service) {
    throw serviceError("Service not found", 404);
  }

  // Prevent deletion when active bookings exist.
  const activeBookingCount = await Booking.countDocuments({
    serviceId: service._id,
    isDeleted: false,
    status: {
      $in: [
        "Pending",
        "Confirmed",
        "Assigned",
        "In Progress",
      ],
    },
  });

  if (activeBookingCount > 0) {
    throw new AppError(
      "Cannot delete a service with active bookings",
      409,
      "SERVICE_HAS_ACTIVE_BOOKINGS"
    );
  }

  service.isDeleted = true;
  service.status = "Inactive";

  await service.save();

  return {
    message: "Service archived successfully",
  };
}

// ==========================================
// SERVICE CATEGORY MANAGEMENT
// ==========================================

export async function createServiceCategory(input: {
  name: string;
  description?: string;
  status?: "Active" | "Inactive";
}) {
  const name = normalizeName(input.name);

  const existing = await ServiceCategory.findOne({
    name,
    isDeleted: false,
  }).collation({
    locale: "en",
    strength: 2,
  });

  if (existing) {
    throw serviceError(
      "Service category already exists",
      409
    );
  }

  return ServiceCategory.create({
    ...input,
    name,
  });
}

export async function getServiceCategories() {
  return ServiceCategory.find({
    isDeleted: false,
  }).sort({ name: 1 });
}

export async function updateServiceCategory(
  id: string,
  input: {
    name?: string;
    description?: string;
    status?: "Active" | "Inactive";
  }
) {
  const category = await ServiceCategory.findOne({
    _id: id,
    isDeleted: false,
  });

  if (!category) {
    throw serviceError(
      "Service category not found",
      404
    );
  }

  if (input.name) {
    const name = normalizeName(input.name);

    const duplicate = await ServiceCategory.findOne({
      _id: { $ne: id },
      name,
      isDeleted: false,
    }).collation({
      locale: "en",
      strength: 2,
    });

    if (duplicate) {
      throw serviceError(
        "Service category already exists",
        409
      );
    }

    input.name = name;
  }

  Object.assign(category, input);

  await category.save();

  return category;
}

export async function deleteServiceCategory(
  id: string
) {
  const category = await ServiceCategory.findOne({
    _id: id,
    isDeleted: false,
  });

  if (!category) {
    throw serviceError(
      "Service category not found",
      404
    );
  }

  const linkedServices = await Service.countDocuments({
    categoryId: id,
    isDeleted: false,
  });

  if (linkedServices > 0) {
    throw serviceError(
      "Cannot delete category because services are linked to it",
      409
    );
  }

  category.isDeleted = true;
  category.status = "Inactive";

  await category.save();

  return {
    message: "Service category archived successfully",
  };
}
