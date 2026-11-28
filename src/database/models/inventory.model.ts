
import { Schema, model, Types, type InferSchemaType } from "mongoose";

const inventorySchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      unique: true,
    },

    quantityAvailable: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

inventorySchema.index({ quantityAvailable: 1 });

export type IInventory = InferSchemaType<typeof inventorySchema> & {
  _id: Types.ObjectId;
};

export const Inventory = model("Inventory", inventorySchema);
