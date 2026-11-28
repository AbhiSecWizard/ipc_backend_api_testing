import {
  Schema,
  model,
  type HydratedDocument
} from "mongoose";

export type ExpenseStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "paid";

export type ExpensePaymentMethod =
  | "cash"
  | "bank_transfer"
  | "upi"
  | "cheque"
  | "card"
  | "other";

export interface IExpense {
  expenseNumber: string;
  title: string;
  category: string;
  description?: string;
  amount: number;
  expenseDate: Date;
  paymentMethod?: ExpensePaymentMethod;
  paymentReference?: string;
  paidTo?: string;
  receiptUrl?: string;
  status: ExpenseStatus;
  rejectionReason?: string;
  approvedBy?: Schema.Types.ObjectId;
  approvedAt?: Date;
  paidBy?: Schema.Types.ObjectId;
  paidAt?: Date;
  createdBy: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ExpenseDocument = HydratedDocument<IExpense>;

const expenseSchema = new Schema<IExpense>(
  {
    expenseNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01
    },
    expenseDate: {
      type: Date,
      required: true,
      index: true
    },
    paymentMethod: {
      type: String,
      enum: [
        "cash",
        "bank_transfer",
        "upi",
        "cheque",
        "card",
        "other"
      ]
    },
    paymentReference: {
      type: String,
      trim: true,
      maxlength: 150
    },
    paidTo: {
      type: String,
      trim: true,
      maxlength: 200
    },
    receiptUrl: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "rejected",
        "paid"
      ],
      default: "pending",
      index: true
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    approvedAt: Date,
    paidBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    paidAt: Date,
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: Date,
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

expenseSchema.index({
  status: 1,
  expenseDate: -1
});

expenseSchema.index({
  category: 1,
  expenseDate: -1
});

export const Expense = model<IExpense>(
  "Expense",
  expenseSchema
);