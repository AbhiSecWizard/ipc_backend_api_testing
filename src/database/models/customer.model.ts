
import {
  Schema,
  model,
  type Model,
  type HydratedDocument
} from "mongoose";

export type CustomerType = "individual" | "business";

export type CustomerStatus =
  | "active"
  | "inactive"
  | "archived";

export interface CustomerAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ICustomer {
  customerCode: string;

  name: string;
  customerType: CustomerType;

  phone: string;
  normalizedPhone: string;

  email?: string;
  normalizedEmail?: string;

  address: CustomerAddress;

  gstin?: string;
  notes?: string;

  status: CustomerStatus;

  createdBy: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

export type CustomerDocument = HydratedDocument<ICustomer>;

const addressSchema = new Schema<CustomerAddress>(
  {
    addressLine1: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    addressLine2: {
      type: String,
      trim: true,
      maxlength: 150
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    postalCode: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20
    },

    country: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: "India"
    }
  },
  {
    _id: false
  }
);

const customerSchema = new Schema<ICustomer>(
  {
    customerCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150
    },

    customerType: {
      type: String,
      enum: ["individual", "business"],
      required: true,
      default: "individual"
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    normalizedPhone: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true
    },

    normalizedEmail: {
      type: String,
      trim: true,
      lowercase: true
    },

    address: {
      type: addressSchema,
      required: true
    },

    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 15
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000
    },

    status: {
      type: String,
      enum: ["active", "inactive", "archived"],
      default: "active",
      required: true
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

customerSchema.index(
  { normalizedPhone: 1 },
  { unique: true }
);

customerSchema.index(
  { normalizedEmail: 1 },
  {
    unique: true,
    partialFilterExpression: {
      normalizedEmail: { $type: "string" }
    }
  }
);

customerSchema.index({
  status: 1,
  createdAt: -1
});

customerSchema.index({
  name: "text",
  customerCode: "text"
});

export const Customer: Model<ICustomer> = model<ICustomer>(
  "Customer",
  customerSchema
);
