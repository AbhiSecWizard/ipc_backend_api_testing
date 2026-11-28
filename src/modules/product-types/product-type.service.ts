
import { Types } from "mongoose";

import {
  ProductType,
} from "../../database/models/product-type.model.js";

import {
  Product,
} from "../../database/models/product.model.js";

import type {
  CreateProductTypeInput,
  ProductTypeListQuery,
  ProductTypeStatus,
  UpdateProductTypeInput,
} from "./product-type.types.js";

function serviceError(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureNameAvailable(
  name: string,
  excludeId?: string
) {
  const filter: Record<string, unknown> = {
    normalizedName: normalizeName(name),
  };

  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const existing = await ProductType.findOne(filter);

  if (existing) {
    throw serviceError("Product type name already exists", 409);
  }
}

async function ensureParentIsValid(
  parentId?: string | null,
  currentId?: string
) {
  if (!parentId) return;

  if (currentId && parentId === currentId) {
    throw serviceError(
      "A category cannot be its own parent",
      400
    );
  }

  const parent = await ProductType.findById(parentId);

  if (!parent) {
    throw serviceError("Parent category not found", 404);
  }

  if (parent.status !== "active") {
    throw serviceError(
      "Parent category must be active",
      400
    );
  }

  // Walk up the parent chain to prevent circular references.
  let currentParentId = parent.parent
    ? String(parent.parent)
    : null;

  while (currentParentId) {
    if (currentParentId === currentId) {
      throw serviceError(
        "Circular category hierarchy is not allowed",
        400
      );
    }

    const ancestor = await ProductType.findById(
      currentParentId
    )
      .select("parent")
      .lean();

    if (!ancestor) break;

    currentParentId = ancestor.parent
      ? String(ancestor.parent)
      : null;
  }
}

export async function createProductType(
  input: CreateProductTypeInput,
  userId: string
) {
  await ensureNameAvailable(input.name);
  await ensureParentIsValid(input.parent);

  return ProductType.create({
    name: input.name.trim(),
    normalizedName: normalizeName(input.name),
    description: input.description,
    parent: input.parent
      ? new Types.ObjectId(input.parent)
      : null,
    createdBy: new Types.ObjectId(userId),
  });
}

export async function getProductTypes(
  query: ProductTypeListQuery
) {
  const filter: Record<string, unknown> = {
    status: query.status ?? { $ne: "archived" },
  };

  if (query.parent) {
    filter.parent = new Types.ObjectId(query.parent);
  }

  if (query.search) {
    const regex = new RegExp(
      escapeRegex(query.search),
      "i"
    );

    filter.name = regex;
  }

  const skip = (query.page - 1) * query.limit;

  const [data, total] = await Promise.all([
    ProductType.find(filter)
      .populate("parent", "name")
      .sort({ name: 1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),

    ProductType.countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getProductTypeById(id: string) {
  const productType = await ProductType.findById(id)
    .populate("parent", "name")
    .lean();

  if (!productType) {
    throw serviceError("Product type not found", 404);
  }

  return productType;
}

export async function updateProductType(
  id: string,
  input: UpdateProductTypeInput,
  userId: string
) {
  const productType = await ProductType.findById(id);

  if (!productType) {
    throw serviceError("Product type not found", 404);
  }

  if (productType.status === "archived") {
    throw serviceError(
      "Archived categories cannot be updated",
      400
    );
  }

  if (input.name) {
    await ensureNameAvailable(input.name, id);

    productType.name = input.name.trim();
    productType.normalizedName = normalizeName(
      input.name
    );
  }

  if (input.description !== undefined) {
    productType.description = input.description;
  }

  if (input.parent !== undefined) {
    await ensureParentIsValid(input.parent, id);

    productType.parent = input.parent
      ? new Types.ObjectId(input.parent)
      : null;
  }

  productType.updatedBy = new Types.ObjectId(userId);

  await productType.save();

  return productType;
}

export async function updateProductTypeStatus(
  id: string,
  status: Exclude<ProductTypeStatus, "archived">,
  userId: string
) {
  const productType = await ProductType.findById(id);

  if (!productType) {
    throw serviceError("Product type not found", 404);
  }

  if (productType.status === "archived") {
    throw serviceError(
      "Archived categories cannot be reactivated",
      400
    );
  }

  if (status === "inactive") {
    const activeChildren = await ProductType.countDocuments({
      parent: productType._id,
      status: "active",
    });

    if (activeChildren > 0) {
      throw serviceError(
        "Deactivate or move active subcategories first",
        400
      );
    }
  }

  productType.status = status;
  productType.updatedBy = new Types.ObjectId(userId);

  await productType.save();

  return productType;
}

export async function archiveProductType(
  id: string,
  userId: string
) {
  const productType = await ProductType.findById(id);

  if (!productType) {
    throw serviceError("Product type not found", 404);
  }

  const [activeChildren, activeProducts] =
    await Promise.all([
      ProductType.countDocuments({
        parent: productType._id,
        status: "active",
      }),

      Product.countDocuments({
        productType: productType._id,
        status: { $ne: "archived" },
      }),
    ]);

  if (activeChildren > 0) {
    throw serviceError(
      "Category has active subcategories",
      400
    );
  }

  if (activeProducts > 0) {
    throw serviceError(
      "Category is assigned to active products",
      400
    );
  }

  productType.status = "archived";
  productType.updatedBy = new Types.ObjectId(userId);

  await productType.save();

  return productType;
}
