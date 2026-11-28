
import { Schema, model, Types, type InferSchemaType } from "mongoose";

// =====================================================
// INVOICE ITEM SCHEMA
// =====================================================

const invoiceItemSchema = new Schema(
  {
    itemType: {
      type: String,
      enum: ["service", "product", "other"],
      required: true,
    },

    referenceId: {
      type: Schema.Types.ObjectId,
      default: null,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001,
    },

    unit: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "unit",
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    taxAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

// =====================================================
// BILLING ADDRESS SCHEMA
// =====================================================

const billingAddressSchema = new Schema(
  {
    addressLine1: {
      type: String,
      required: true,
    },

    addressLine2: {
      type: String,
      default: "",
    },

    city: {
      type: String,
      required: true,
    },

    state: {
      type: String,
      required: true,
    },

    postalCode: {
      type: String,
      required: true,
    },

    country: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

// =====================================================
// INVOICE SCHEMA
// =====================================================

const invoiceSchema = new Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    customerSnapshot: {
      name: {
        type: String,
        required: true,
      },

      phone: {
        type: String,
        required: true,
      },

      email: {
        type: String,
        default: "",
      },

      gstin: {
        type: String,
        default: "",
      },

      address: {
        type: billingAddressSchema,
        required: true,
      },
    },

    booking: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },

    items: {
      type: [invoiceItemSchema],
      required: true,
      validate: {
        validator: (items: unknown[]) => items.length > 0,
        message: "An invoice must contain at least one item",
      },
    },

    invoiceDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    taxAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    balanceDue: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "issued",
        "partially_paid",
        "paid",
        "overdue",
        "cancelled",
      ],
      default: "draft",
      index: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    termsAndConditions: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    issuedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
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
    versionKey: "__v",
    optimisticConcurrency: true,
  }
);

// =====================================================
// COMPOUND INDEXES
// =====================================================

invoiceSchema.index({ customer: 1, invoiceDate: -1 });

invoiceSchema.index({ status: 1, dueDate: 1 });

invoiceSchema.index({ createdAt: -1 });

// One non-cancelled invoice per booking.
// Multiple invoices without a booking are allowed.
invoiceSchema.index(
  { booking: 1 },
  {
    unique: true,
    partialFilterExpression: {
      booking: { $type: "objectId" },
      status: { $ne: "cancelled" },
    },
  }
);

// =====================================================
// TYPES & MODEL EXPORT
// =====================================================

export type IInvoice = InferSchemaType<typeof invoiceSchema> & {
  _id: Types.ObjectId;
};

export const Invoice = model("Invoice", invoiceSchema);
