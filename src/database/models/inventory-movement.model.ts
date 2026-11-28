import { Schema, model, Types, type InferSchemaType } from "mongoose";

const inventoryMovementSchema = new Schema(
  {
    movementCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    inventory: {
      type: Schema.Types.ObjectId,
      ref: "Inventory",
      required: true,
      index: true,
    },

    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: ["stock_in", "stock_out", "adjustment"],
      required: true,
      index: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
    },

    previousStock: {
      type: Number,
      required: true,
      min: 0,
    },

    newStock: {
      type: Number,
      required: true,
      min: 0,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    referenceType: {
      type: String,
      enum: ["purchase", "job_card", "manual", "other"],
      default: "manual",
    },

    referenceId: {
      type: Schema.Types.ObjectId,
      default: null,
    },

    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

inventoryMovementSchema.index({ product: 1, createdAt: -1 });
inventoryMovementSchema.index({ type: 1, createdAt: -1 });
inventoryMovementSchema.index({ createdAt: -1 });

export type IInventoryMovement =
  InferSchemaType<typeof inventoryMovementSchema> & {
    _id: Types.ObjectId;
  };

export const InventoryMovement = model(
  "InventoryMovement",
  inventoryMovementSchema
);