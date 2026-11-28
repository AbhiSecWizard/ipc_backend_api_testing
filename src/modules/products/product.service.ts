
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";

import { Product } from "../../database/models/product.model.js";
import { ProductType } from "../../database/models/product-type.model.js";

import type {
  CreateProductInput,
  ProductListQuery,
  ProductStatus,
  UpdateProductInput,
} from "./product.types.js";

function createSku() {
  return `PRD-${randomBytes(4).toString("hex").toUpperCase()}`;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serviceError(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

async function ensureProductTypeExists(productTypeId: string) {
  const productType = await ProductType.findById(productTypeId);

  if (!productType) {
    throw serviceError("Product type not found", 404);
  }

  if (productType.status !== "active") {
    throw serviceError(
      "Cannot assign an inactive or archived product type",
      400
    );
  }

  return productType;
}

async function ensureSkuAvailable(
  sku: string,
  excludeProductId?: string
) {
  const query: Record<string, unknown> = {
    sku: sku.toUpperCase(),
  };

  if (excludeProductId) {
    query._id = { $ne: excludeProductId };
  }

  const existingProduct = await Product.findOne(query);

  if (existingProduct) {
    throw serviceError("SKU already exists", 409);
  }
}

export async function createProduct(
  input: CreateProductInput,
  userId: string
) {
  await ensureProductTypeExists(input.productType);

  const sku = (input.sku || createSku()).toUpperCase();

  await ensureSkuAvailable(sku);

  const product = await Product.create({
    ...input,
    sku,
    gstRate: input.gstRate ?? 0,
    minimumStockLevel: input.minimumStockLevel ?? 0,
    createdBy: new Types.ObjectId(userId),
  });

  return product;
}

export async function getProducts(query: ProductListQuery) {
  const {
    page,
    limit,
    search,
    status,
    productType,
    sortBy,
    sortOrder,
  } = query;

  const filter: Record<string, unknown> = {
    status: status ?? { $ne: "archived" },
  };

  if (productType) {
    filter.productType = new Types.ObjectId(productType);
  }

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");

    filter.$or = [
      { name: searchRegex },
      { sku: searchRegex },
      { brand: searchRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("productType", "name")
      .sort({ [sortBy]: sortDirection })
      .skip(skip)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter),
  ]);

  return {
    data: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getProductById(productId: string) {
  const product = await Product.findById(productId)
    .populate("productType", "name")
    .lean();

  if (!product) {
    throw serviceError("Product not found", 404);
  }

  return product;
}

export async function updateProduct(
  productId: string,
  input: UpdateProductInput,
  userId: string
) {
  const product = await Product.findById(productId);

  if (!product) {
    throw serviceError("Product not found", 404);
  }

  if (product.status === "archived") {
    throw serviceError("Archived products cannot be updated", 400);
  }

  if (input.productType) {
    await ensureProductTypeExists(input.productType);
  }

  if (input.sku) {
    await ensureSkuAvailable(input.sku, productId);
    product.sku = input.sku.toUpperCase();
  }

  const { sku, ...updateFields } = input;

  Object.assign(product, updateFields);
  product.updatedBy = new Types.ObjectId(userId);

  await product.save();

  return product;
}

export async function updateProductStatus(
  productId: string,
  status: Exclude<ProductStatus, "archived">,
  userId: string
) {
  const product = await Product.findById(productId);

  if (!product) {
    throw serviceError("Product not found", 404);
  }

  if (product.status === "archived") {
    throw serviceError("Archived products cannot be reactivated", 400);
  }

  product.status = status;
  product.updatedBy = new Types.ObjectId(userId);

  await product.save();

  return product;
}

export async function archiveProduct(
  productId: string,
  userId: string
) {
  const product = await Product.findById(productId);

  if (!product) {
    throw serviceError("Product not found", 404);
  }

  product.status = "archived";
  product.updatedBy = new Types.ObjectId(userId);

  await product.save();

  return product;
}
