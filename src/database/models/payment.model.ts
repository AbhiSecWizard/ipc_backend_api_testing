import {
  Schema,
  model,
  type HydratedDocument
} from "mongoose";

export type PaymentMethod =
  | "cash"
  | "bank_transfer"
  | "upi"
  | "cheque"
  | "razorpay";

export type PaymentStatus =
  | "pending"
  | "success"
  | "failed"
  | "refunded";

export interface IPayment {
  paymentNumber: string;
  invoice: Schema.Types.ObjectId;
  customer: Schema.Types.ObjectId;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  referenceNumber?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  failureReason?: string;
  notes?: string;
  paidAt?: Date;
  createdBy?: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type PaymentDocument = HydratedDocument<IPayment>;

const paymentSchema = new Schema<IPayment>(
  {
    paymentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    invoice: {
      type: Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      index: true
    },

    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    currency: {
      type: String,
      default: "INR",
      uppercase: true
    },

    method: {
      type: String,
      enum: [
        "cash",
        "bank_transfer",
        "upi",
        "cheque",
        "razorpay"
      ],
      required: true
    },

    status: {
      type: String,
      enum: [
        "pending",
        "success",
        "failed",
        "refunded"
      ],
      default: "pending",
      required: true,
      index: true
    },

    transactionId: {
      type: String,
      trim: true
    },

    referenceNumber: {
      type: String,
      trim: true
    },

    razorpayOrderId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true
    },

    razorpayPaymentId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true
    },

    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000
    },

    paidAt: Date,

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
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

paymentSchema.index({
  invoice: 1,
  status: 1,
  createdAt: -1
});

paymentSchema.index({
  customer: 1,
  createdAt: -1
});

export const Payment = model<IPayment>(
  "Payment",
  paymentSchema
);