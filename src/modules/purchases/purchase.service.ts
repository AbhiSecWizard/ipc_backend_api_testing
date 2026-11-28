import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";

import { Purchase } from "../../database/models/purchase.model.js";
import { Supplier } from "../../database/models/supplier.model.js";
import { Product } from "../../database/models/product.model.js";
import { Inventory } from "../../database/models/inventory.model.js";
import { InventoryMovement } from "../../database/models/inventory-movement.model.js";

import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreatePurchaseInput,
  PurchaseListQuery,
  ReceivePurchaseInput,
  UpdatePurchaseInput,
} from "./purchase.types.js";

function createPurchaseNumber() {
  return `PO-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function createMovementCode() {
  return `STK-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureSupplierActive(supplierId: string) {
  const supplier = await Supplier.findById(supplierId);

  if (!supplier) {
    throw new AppError("Supplier not found", 404, "SUPPLIER_NOT_FOUND");
  }

  if (supplier.status !== "active") {
    throw new AppError(
      "Purchases can only be created for active suppliers",
      400,
      "SUPPLIER_NOT_ACTIVE"
    );
  }

  return supplier;
}

async function calculatePurchaseItems(
  items: CreatePurchaseInput["items"]
) {
  const productIds = items.map((item) => item.product);

  if (new Set(productIds).size !== productIds.length) {
    throw new AppError(
      "A product can only appear once in a purchase order",
      400,
      "DUPLICATE_PURCHASE_PRODUCT"
    );
  }

  const calculatedItems = [];
  let subtotal = 0;
  let totalDiscount = 0;
  let taxAmount = 0;

  for (const item of items) {
    const product = await Product.findById(item.product);

    if (!product) {
      throw new AppError(
        `Product not found: ${item.product}`,
        404,
        "PRODUCT_NOT_FOUND"
      );
    }

    if (product.status !== "active") {
      throw new AppError(
        `Product ${product.name} is not active`,
        400,
        "PRODUCT_NOT_ACTIVE"
      );
    }

    const grossAmount = item.quantity * item.unitCost;
    const discount = item.discountAmount ?? 0;

    if (discount > grossAmount) {
      throw new AppError(
        `Discount cannot exceed the item amount for ${product.name}`,
        400,
        "INVALID_PURCHASE_DISCOUNT"
      );
    }

    const taxableAmount = Number((grossAmount - discount).toFixed(2));
    const gstRate = item.gstRate ?? product.gstRate ?? 0;
    const itemTax = Number(
      ((taxableAmount * gstRate) / 100).toFixed(2)
    );
    const lineTotal = Number((taxableAmount + itemTax).toFixed(2));

    calculatedItems.push({
      product: product._id,
      quantity: item.quantity,
      receivedQuantity: 0,
      unitCost: item.unitCost,
      gstRate,
      discountAmount: discount,
      taxableAmount,
      taxAmount: itemTax,
      lineTotal,
    });

    subtotal += grossAmount;
    totalDiscount += discount;
    taxAmount += itemTax;
  }

  return {
    items: calculatedItems,
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(totalDiscount.toFixed(2)),
    taxAmount: Number(taxAmount.toFixed(2)),
    totalAmount: Number(
      (subtotal - totalDiscount + taxAmount).toFixed(2)
    ),
  };
}

export async function createPurchase(
  input: CreatePurchaseInput,
  userId: string
) {
  await ensureSupplierActive(input.supplier);

  const totals = await calculatePurchaseItems(input.items);

  const purchase = await Purchase.create({
    purchaseNumber: createPurchaseNumber(),
    supplier: new Types.ObjectId(input.supplier),
    ...totals,
    orderDate: input.orderDate
      ? new Date(`${input.orderDate}T00:00:00.000Z`)
      : new Date(),
    expectedDeliveryDate: input.expectedDeliveryDate
      ? new Date(`${input.expectedDeliveryDate}T00:00:00.000Z`)
      : null,
    notes: input.notes,
    status: "draft",
    createdBy: new Types.ObjectId(userId),
  });

  return Purchase.findById(purchase._id)
    .populate("supplier", "supplierCode name companyName")
    .populate("items.product", "sku name unit")
    .lean();
}

export async function getPurchases(query: PurchaseListQuery) {
  const {
    page,
    limit,
    search,
    supplier,
    status,
    from,
    to,
    sortBy,
    sortOrder,
  } = query;

  const filter: Record<string, unknown> = {};

  if (supplier) {
    filter.supplier = new Types.ObjectId(supplier);
  }

  if (status) {
    filter.status = status;
  }

  if (from || to) {
    const dateFilter: Record<string, Date> = {};

    if (from) {
      dateFilter.$gte = new Date(`${from}T00:00:00.000Z`);
    }

    if (to) {
      dateFilter.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    filter.orderDate = dateFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");

    const matchingSuppliers = await Supplier.find({
      $or: [
        { name: regex },
        { companyName: regex },
        { supplierCode: regex },
      ],
    }).select("_id");

    filter.$or = [
      { purchaseNumber: regex },
      { supplier: { $in: matchingSuppliers.map((s) => s._id) } },
    ];
  }

  const skip = (page - 1) * limit;
  const direction = sortOrder === "asc" ? 1 : -1;

  const [data, total] = await Promise.all([
    Purchase.find(filter)
      .populate("supplier", "supplierCode name companyName")
      .populate("items.product", "sku name unit")
      .sort({ [sortBy]: direction })
      .skip(skip)
      .limit(limit)
      .lean(),

    Purchase.countDocuments(filter),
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

export async function getPurchaseById(id: string) {
  const purchase = await Purchase.findById(id)
    .populate("supplier")
    .populate("items.product", "sku name brand unit purchasePrice gstRate")
    .populate("createdBy", "name email")
    .populate("updatedBy", "name email")
    .lean();

  if (!purchase) {
    throw new AppError("Purchase not found", 404, "PURCHASE_NOT_FOUND");
  }

  return purchase;
}

export async function updatePurchase(
  id: string,
  input: UpdatePurchaseInput,
  userId: string
) {
  const purchase = await Purchase.findById(id);

  if (!purchase) {
    throw new AppError("Purchase not found", 404, "PURCHASE_NOT_FOUND");
  }

  if (purchase.status !== "draft") {
    throw new AppError(
      "Only draft purchases can be edited",
      400,
      "PURCHASE_NOT_EDITABLE"
    );
  }

  if (input.supplier) {
    await ensureSupplierActive(input.supplier);
    purchase.supplier = new Types.ObjectId(input.supplier);
  }

  if (input.items) {
    const totals = await calculatePurchaseItems(input.items);

    purchase.items = totals.items as typeof purchase.items;
    purchase.subtotal = totals.subtotal;
    purchase.discountAmount = totals.discountAmount;
    purchase.taxAmount = totals.taxAmount;
    purchase.totalAmount = totals.totalAmount;
  }

  if (input.orderDate) {
    purchase.orderDate = new Date(
      `${input.orderDate}T00:00:00.000Z`
    );
  }

  if (input.expectedDeliveryDate !== undefined) {
    purchase.expectedDeliveryDate = input.expectedDeliveryDate
      ? new Date(`${input.expectedDeliveryDate}T00:00:00.000Z`)
      : null;
  }

  if (input.notes !== undefined) {
    purchase.notes = input.notes;
  }

  purchase.updatedBy = new Types.ObjectId(userId);

  await purchase.save();

  return getPurchaseById(id);
}

export async function updatePurchaseStatus(
  id: string,
  status: "ordered" | "cancelled",
  userId: string
) {
  const purchase = await Purchase.findById(id);

  if (!purchase) {
    throw new AppError("Purchase not found", 404, "PURCHASE_NOT_FOUND");
  }

  if (status === "ordered") {
    if (purchase.status !== "draft") {
      throw new AppError(
        "Only draft purchases can be marked as ordered",
        400,
        "INVALID_PURCHASE_STATUS"
      );
    }

    await ensureSupplierActive(String(purchase.supplier));
  }

  if (status === "cancelled") {
    if (!["draft", "ordered"].includes(purchase.status)) {
      throw new AppError(
        "Only draft or ordered purchases can be cancelled",
        400,
        "INVALID_PURCHASE_STATUS"
      );
    }
  }

  purchase.status = status;
  purchase.updatedBy = new Types.ObjectId(userId);

  await purchase.save();

  return getPurchaseById(id);
}

export async function receivePurchase(
  id: string,
  input: ReceivePurchaseInput,
  userId: string
) {
  const session = await mongoose.startSession();

  try {
    let result: unknown;

    await session.withTransaction(async () => {
      const purchase = await Purchase.findById(id).session(session);

      if (!purchase) {
        throw new AppError(
          "Purchase not found",
          404,
          "PURCHASE_NOT_FOUND"
        );
      }

      if (!["ordered", "partially_received"].includes(purchase.status)) {
        throw new AppError(
          "Only ordered purchases can receive stock",
          400,
          "PURCHASE_NOT_RECEIVABLE"
        );
      }

      const receivedItemIds = new Set<string>();

      for (const receivedItem of input.items) {
        if (receivedItemIds.has(receivedItem.itemId)) {
          throw new AppError(
            "A purchase item cannot be repeated in one receipt",
            400,
            "DUPLICATE_RECEIPT_ITEM"
          );
        }

        receivedItemIds.add(receivedItem.itemId);

        const purchaseItem = purchase.items.find(
          (item) => String(item._id) === receivedItem.itemId
        );

        if (!purchaseItem) {
          throw new AppError(
            "Purchase item not found",
            404,
            "PURCHASE_ITEM_NOT_FOUND"
          );
        }

        const remainingQuantity =
          purchaseItem.quantity - purchaseItem.receivedQuantity;

        if (receivedItem.quantity > remainingQuantity) {
          throw new AppError(
            `Cannot receive more than the remaining quantity (${remainingQuantity})`,
            400,
            "RECEIVED_QUANTITY_EXCEEDED"
          );
        }

        const productId = String(purchaseItem.product);

        let inventory = await Inventory.findOne({
          product: purchaseItem.product,
        }).session(session);

        if (!inventory) {
          const created = await Inventory.create(
            [
              {
                product: purchaseItem.product,
                quantityAvailable: 0,
                createdBy: new Types.ObjectId(userId),
              },
            ],
            { session }
          );

          inventory = created[0]!;
        }

        const previousStock = inventory.quantityAvailable;
        const newStock = previousStock + receivedItem.quantity;

        inventory.quantityAvailable = newStock;
        inventory.updatedBy = new Types.ObjectId(userId);

        await inventory.save({ session });

        await InventoryMovement.create(
          [
            {
              movementCode: createMovementCode(),
              inventory: inventory._id,
              product: purchaseItem.product,
              type: "stock_in",
              quantity: receivedItem.quantity,
              previousStock,
              newStock,
              reason: `Stock received against purchase ${purchase.purchaseNumber}${input.notes ? `: ${input.notes}` : ""}`,
              referenceType: "purchase",
              referenceId: purchase._id,
              performedBy: new Types.ObjectId(userId),
            },
          ],
          { session }
        );

        purchaseItem.receivedQuantity += receivedItem.quantity;

        if (!productId) {
          throw new AppError(
            "Invalid product reference",
            400,
            "INVALID_PURCHASE_PRODUCT"
          );
        }
      }

      const allReceived = purchase.items.every(
        (item) => item.receivedQuantity >= item.quantity
      );

      const anyReceived = purchase.items.some(
        (item) => item.receivedQuantity > 0
      );

      purchase.status = allReceived
        ? "received"
        : anyReceived
          ? "partially_received"
          : "ordered";

      if (allReceived) {
        purchase.receivedAt = new Date();
      }

      purchase.updatedBy = new Types.ObjectId(userId);

      await purchase.save({ session });

      result = {
        purchaseId: purchase._id,
        purchaseNumber: purchase.purchaseNumber,
        status: purchase.status,
        items: purchase.items,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

export async function getPurchaseSummary() {
  const [statusSummary, totals] = await Promise.all([
    Purchase.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]),

    Purchase.aggregate([
      {
        $match: {
          status: { $ne: "cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: 1 },
          totalPurchaseValue: { $sum: "$totalAmount" },
        },
      },
    ]),
  ]);

  return {
    statuses: statusSummary,
    totals: totals[0] ?? {
      totalPurchases: 0,
      totalPurchaseValue: 0,
    },
  };
}