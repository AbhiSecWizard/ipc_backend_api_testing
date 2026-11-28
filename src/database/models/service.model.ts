import {
  Schema,
  model,
  Types,
  InferSchemaType,
} from "mongoose";

const serviceSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },

    serviceType: {
      type: String,
      enum: ["Residential", "Commercial", "Both"],
      required: true,
      default: "Both",
    },

    productIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Product",
      },
    ],

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

serviceSchema.index({ categoryId: 1, status: 1 });
serviceSchema.index({ serviceType: 1, status: 1 });
serviceSchema.index({ createdAt: -1 });

export type ServiceDocument = InferSchemaType<
  typeof serviceSchema
>;

export const Service = model(
  "Service",
  serviceSchema
);