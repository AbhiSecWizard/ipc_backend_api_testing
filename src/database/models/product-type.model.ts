
import { Schema, model, Types, type InferSchemaType } from "mongoose";

const productTypeSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    normalizedName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    parent: {
      type: Schema.Types.ObjectId,
      ref: "ProductType",
      default: null,
      index: true,
    },

    status: {
      type: String,
      enum: ["active", "inactive", "archived"],
      default: "active",
      index: true,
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
    versionKey: false,
  }
);

productTypeSchema.index({ status: 1, name: 1 });
productTypeSchema.index({ parent: 1, status: 1 });

export type IProductType = InferSchemaType<
  typeof productTypeSchema
> & {
  _id: Types.ObjectId;
};

export const ProductType = model(
  "ProductType",
  productTypeSchema
);
