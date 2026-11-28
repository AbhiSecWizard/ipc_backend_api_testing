
import mongoose, { Schema, Types } from "mongoose";

// =====================================================
// FEEDBACK INTERFACE
// =====================================================

export interface IFeedback {
  customerId: Types.ObjectId;
  serviceId: Types.ObjectId;
  bookingId?: Types.ObjectId | null;

  rating: number;
  comment: string;
  date: string;

  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;

  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;
}

// =====================================================
// FEEDBACK SCHEMA
// =====================================================

const feedbackSchema = new Schema<IFeedback>(
  {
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

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be a whole number from 1 to 5",
      },
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 5000,
    },

    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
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

// =====================================================
// INDEXES
// =====================================================

// Only one active feedback record per booking.
feedbackSchema.index(
  { bookingId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      bookingId: { $type: "objectId" },
      isDeleted: false,
    },
  }
);

// Customer feedback history
feedbackSchema.index({
  customerId: 1,
  date: -1,
});

// Service rating lookup
feedbackSchema.index({
  serviceId: 1,
  rating: 1,
});

// Rating history
feedbackSchema.index({
  rating: 1,
  date: -1,
});

// =====================================================
// MODEL EXPORT
// =====================================================

export const Feedback: mongoose.Model<IFeedback> =
  (mongoose.models.Feedback as mongoose.Model<IFeedback> | undefined) ??
  mongoose.model<IFeedback>("Feedback", feedbackSchema);
