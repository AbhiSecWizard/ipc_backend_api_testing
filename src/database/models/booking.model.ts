// import mongoose, { Schema, Types } from "mongoose";

// export const BOOKING_STATUSES = [
//   "Pending",
//   "Confirmed",
//   "Assigned",
//   "In Progress",
//   "Completed",
//   "Cancelled",
// ] as const;

// export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// export interface IBooking {
//   bookingCode: string;
//   customerId: Types.ObjectId;
//   serviceId: Types.ObjectId;
//   date: string;
//   time: string;
//   address: string;
//   technicianId?: Types.ObjectId | null;
//   price: number;
//   discount: number;
//   finalAmount: number;
//   status: BookingStatus;
//   notes?: string;
//   createdBy: Types.ObjectId;
//   updatedBy?: Types.ObjectId | null;
//   isDeleted: boolean;
//   deletedAt?: Date | null;
//   deletedBy?: Types.ObjectId | null;
//   createdAt: Date;
//   updatedAt: Date;
// }

// const bookingSchema = new Schema<IBooking>(
//   {
//     bookingCode: { type: String, required: true, unique: true, trim: true },
//     customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
//     serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true, index: true },
//     date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
//     time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
//     address: { type: String, required: true, trim: true, maxlength: 1000 },
//     technicianId: { type: Schema.Types.ObjectId, ref: "Employee", default: null, index: true },
//     price: { type: Number, required: true, min: 0 },
//     discount: { type: Number, default: 0, min: 0 },
//     finalAmount: { type: Number, required: true, min: 0 },
//     status: { type: String, enum: BOOKING_STATUSES, default: "Pending", index: true },
//     notes: { type: String, trim: true, maxlength: 2000 },
//     createdBy: { type: Schema.Types.ObjectId, required: true, ref: "User" },
//     updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
//     isDeleted: { type: Boolean, default: false, index: true },
//     deletedAt: { type: Date, default: null },
//     deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
//   },
//   { timestamps: true, versionKey: false }
// );

// bookingSchema.index({ date:  1, time: 1, status: 1 });
// bookingSchema.index({ customerId: 1, createdAt: -1 });
// bookingSchema.index({ technicianId: 1, date: 1, time: 1 });
// bookingSchema.index({ status: 1, date: 1, isDeleted: 1 });

// export const Booking = mongoose.models.Booking || mongoose.model<IBooking>("Booking", bookingSchema);


import mongoose, { Schema, Types } from "mongoose";

// Booking status constants
export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Assigned",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// Booking interface
export interface IBooking {
  bookingCode: string;
  customerId: Types.ObjectId;
  serviceId: Types.ObjectId;
  date: string;
  time: string;
  address: string;
  technicianId?: Types.ObjectId | null;
  price: number;
  discount: number;
  finalAmount: number;
  status: BookingStatus;
  notes?: string;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

// Booking schema
const bookingSchema = new Schema<IBooking>(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },

    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },

    time: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },

    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    technicianId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      default: null,
      index: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    finalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "Pending",
      index: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
bookingSchema.index({ date: 1, time: 1, status: 1 });
bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ technicianId: 1, date: 1, time: 1 });
bookingSchema.index({ status: 1, date: 1, isDeleted: 1 });

// Reuse existing model or create a new one
export const Booking: mongoose.Model<IBooking> =
  (mongoose.models.Booking as mongoose.Model<IBooking> | undefined) ??
  mongoose.model<IBooking>("Booking", bookingSchema);
