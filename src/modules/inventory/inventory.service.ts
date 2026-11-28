import { randomBytes } from "node:crypto";

import mongoose, { Types } from "mongoose";

import { Inventory } from "../../database/models/inventory.model.js";
import { InventoryMovement } from "../../database/models/inventory-movement.model.js";
import { Product } from "../../database/models/product.model.js";

import type {
  InventoryListQuery,
  InventoryMovementQuery,
  StockAdjustmentInput,
  StockMovementInput,
} from "./inventory.types.js";

import { AppError } from "../../shared/errors/app-error.js";

function createMovementCode() {
  return `STK-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureProductExists(productId: string) {
  const product = await Product.findById(productId);

  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  if (product.status !== "active") {
    throw new AppError(
      "Inventory cannot be changed for an inactive or archived product",
      400,
      "PRODUCT_NOT_ACTIVE"
    );
  }

  return product;
}

async function ensureInventoryExists(productId: string, userId: string) {
  let inventory = await Inventory.findOne({ product: productId });

  if (!inventory) {
    try {
      inventory = await Inventory.create({
        product: new Types.ObjectId(productId),
        quantityAvailable: 0,
        createdBy: new Types.ObjectId(userId),
      });
    } catch (error) {
      if (
        !error ||
        typeof error !== "object" ||
        !("code" in error) ||
        error.code !== 11000
      ) {
        throw error;
      }

      inventory = await Inventory.findOne({ product: productId });
    }
  }

  if (!inventory) {
    throw new AppError(
      "Unable to initialize inventory",
      500,
      "INVENTORY_INITIALIZATION_FAILED"
    );
  }

  return inventory;
}

async function recordMovement(
  productId: string,
  type: "stock_in" | "stock_out" | "adjustment",
  quantity: number,
  reason: string,
  userId: string,
  referenceType: "purchase" | "job_card" | "manual" | "other" = "manual",
  referenceId?: string
) {
  await ensureProductExists(productId);
  await ensureInventoryExists(productId, userId);

  const session = await mongoose.startSession();
  let result: unknown;

  try {
    await session.withTransaction(async () => {
      const inventory = await Inventory.findOne({
        product: productId,
      }).session(session);

      if (!inventory) {
        throw new AppError(
          "Inventory record not found",
          404,
          "INVENTORY_NOT_FOUND"
        );
      }

      const previousStock = inventory.quantityAvailable;
      let newStock = previousStock;

      if (type === "stock_in") {
        newStock = previousStock + quantity;
      }

      if (type === "stock_out") {
        if (quantity > previousStock) {
          throw new AppError(
            `Insufficient stock. Available quantity: ${previousStock}`,
            400,
            "INSUFFICIENT_STOCK"
          );
        }

        newStock = previousStock - quantity;
      }

      if (type === "adjustment") {
        newStock = quantity;
      }

      inventory.quantityAvailable = newStock;
      inventory.updatedBy = new Types.ObjectId(userId);

      await inventory.save({ session });

      const movement = await InventoryMovement.create(
        [
          {
            movementCode: createMovementCode(),
            inventory: inventory._id,
            product: new Types.ObjectId(productId),
            type,
            quantity:
              type === "adjustment"
                ? Math.abs(newStock - previousStock)
                : quantity,
            previousStock,
            newStock,
            reason,
            referenceType,
            referenceId: referenceId
              ? new Types.ObjectId(referenceId)
              : null,
            performedBy: new Types.ObjectId(userId),
          },
        ],
        { session }
      );

      result = {
        inventory,
        movement: movement[0],
      };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

export async function stockIn(
  input: StockMovementInput,
  userId: string
) {
  return recordMovement(
    input.product,
    "stock_in",
    input.quantity,
    input.reason,
    userId,
    input.referenceType ?? "manual",
    input.referenceId
  );
}

export async function stockOut(
  input: StockMovementInput,
  userId: string
) {
  return recordMovement(
    input.product,
    "stock_out",
    input.quantity,
    input.reason,
    userId,
    input.referenceType ?? "manual",
    input.referenceId
  );
}

export async function adjustStock(
  input: StockAdjustmentInput,
  userId: string
) {
  return recordMovement(
    input.product,
    "adjustment",
    input.newQuantity,
    input.reason,
    userId
  );
}

export async function getInventory(query: InventoryListQuery) {
  const {
    page,
    limit,
    search,
    stockStatus,
    sortBy,
    sortOrder,
  } = query;

  type InventoryListItem = {
    _id: Types.ObjectId;
    quantityAvailable: number;
    createdAt: Date;
    updatedAt: Date;
    product: {
      name?: string;
      sku?: string;
      brand?: string;
      minimumStockLevel?: number;
      status?: string;
    } | null;
  };

  const records = await Inventory.find()
    .populate({
      path: "product",
      select:
        "name sku brand unit purchasePrice sellingPrice minimumStockLevel status",
      match: { status: { $ne: "archived" } },
    })
    .lean();

  let filtered = (records as unknown as InventoryListItem[]).filter(
    (item) => item.product !== null
  );

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");

    filtered = filtered.filter((item) => {
      const product = item.product!;

      return (
        searchRegex.test(product.name ?? "") ||
        searchRegex.test(product.sku ?? "") ||
        searchRegex.test(product.brand ?? "")
      );
    });
  }

  if (stockStatus === "out_of_stock") {
    filtered = filtered.filter(
      (item) => item.quantityAvailable === 0
    );
  }

  if (stockStatus === "in_stock") {
    filtered = filtered.filter(
      (item) => item.quantityAvailable > 0
    );
  }

  if (stockStatus === "low_stock") {
    filtered = filtered.filter((item) => {
      const minimumStockLevel =
        item.product?.minimumStockLevel ?? 0;

      return (
        item.quantityAvailable > 0 &&
        item.quantityAvailable <= minimumStockLevel
      );
    });
  }

  const total = filtered.length;
  const sortDirection = sortOrder === "asc" ? 1 : -1;

  filtered.sort((a, b) => {
    const first =
      sortBy === "quantityAvailable"
        ? a.quantityAvailable
        : new Date(a[sortBy]).getTime();

    const second =
      sortBy === "quantityAvailable"
        ? b.quantityAvailable
        : new Date(b[sortBy]).getTime();

    return sortDirection * (first - second);
  });

  const skip = (page - 1) * limit;
  const data = filtered.slice(skip, skip + limit);

  const allRecords = (records as unknown as InventoryListItem[]).filter(
    (item) => item.product !== null
  );

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary: {
      totalProducts: allRecords.length,

      lowStockProducts: allRecords.filter((item) => {
        const minimumStockLevel =
          item.product?.minimumStockLevel ?? 0;

        return (
          item.quantityAvailable > 0 &&
          item.quantityAvailable <= minimumStockLevel
        );
      }).length,

      outOfStockProducts: allRecords.filter(
        (item) => item.quantityAvailable === 0
      ).length,
    },
  };
}

export async function getInventoryByProduct(productId: string) {
  const product = await Product.findById(productId).lean();

  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const inventory = await Inventory.findOne({ product: productId })
    .populate("product")
    .lean();

  if (!inventory) {
    return {
      product,
      quantityAvailable: 0,
      minimumStockLevel: product.minimumStockLevel ?? 0,
      stockStatus: "out_of_stock",
    };
  }

  const minimumStockLevel = product.minimumStockLevel ?? 0;
  let stockStatus = "in_stock";

  if (inventory.quantityAvailable === 0) {
    stockStatus = "out_of_stock";
  } else if (inventory.quantityAvailable <= minimumStockLevel) {
    stockStatus = "low_stock";
  }

  return {
    ...inventory,
    minimumStockLevel,
    stockStatus,
  };
}

export async function getLowStockProducts() {
  const records = await Inventory.find({
    quantityAvailable: { $gt: 0 },
  })
    .populate({
      path: "product",
      match: {
        status: "active",
      },
      select:
        "name sku brand unit minimumStockLevel purchasePrice sellingPrice",
    })
    .lean();

  return records.filter((item) => {
    const product = item.product as unknown as {
      minimumStockLevel?: number;
    } | null;

    return (
      product !== null &&
      product !== undefined &&
      item.quantityAvailable <= (product.minimumStockLevel ?? 0)
    );
  });
}

export async function getOutOfStockProducts() {
  return Inventory.find({
    quantityAvailable: 0,
  })
    .populate({
      path: "product",
      match: { status: "active" },
      select: "name sku brand unit minimumStockLevel",
    })
    .lean()
    .then((records) =>
      records.filter((item) => item.product !== null)
    );
}

export async function getInventoryMovements(
  query: InventoryMovementQuery
) {
  const {
    page,
    limit,
    product,
    type,
    from,
    to,
    sortOrder,
  } = query;

  const filter: Record<string, unknown> = {};

  if (product) {
    filter.product = new Types.ObjectId(product);
  }

  if (type) {
    filter.type = type;
  }

  if (from || to) {
    const createdAt: Record<string, Date> = {};

    if (from) {
      createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
    }

    if (to) {
      createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    filter.createdAt = createdAt;
  }

  const skip = (page - 1) * limit;
  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const [data, total] = await Promise.all([
    InventoryMovement.find(filter)
      .populate("product", "name sku unit")
      .populate("performedBy", "name email")
      .sort({ createdAt: sortDirection })
      .skip(skip)
      .limit(limit)
      .lean(),

    InventoryMovement.countDocuments(filter),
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

export async function getInventoryMovementById(id: string) {
  const movement = await InventoryMovement.findById(id)
    .populate("product", "name sku unit")
    .populate("performedBy", "name email")
    .populate("inventory")
    .lean();

  if (!movement) {
    throw new AppError(
      "Inventory movement not found",
      404,
      "INVENTORY_MOVEMENT_NOT_FOUND"
    );
  }

  return movement;
}
