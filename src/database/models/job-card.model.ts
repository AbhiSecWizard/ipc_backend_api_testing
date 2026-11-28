
import mongoose, { Schema, Types } from "mongoose";

export const JOB_CARD_STATUSES = [
  "Open",
  "In Progress",
  "On Hold",
  "Completed"
] as const;

export const JOB_CARD_PRIORITIES = [
  "Low",
  "Normal",
  "High",
  "Urgent"
] as const;

export type JobCardStatus =
  (typeof JOB_CARD_STATUSES)[number];

export type JobCardPriority =
  (typeof JOB_CARD_PRIORITIES)[number];

export interface IJobProgress {
  status: JobCardStatus;
  note: string;
  updatedBy: Types.ObjectId;
  createdAt: Date;
}

export interface IJobCard {
  jobCardCode: string;

  bookingId: Types.ObjectId;
  customerId: Types.ObjectId;
  serviceId: Types.ObjectId;
  technicianId: Types.ObjectId;

  status: JobCardStatus;
  priority: JobCardPriority;

  issueDescription?: string;
  diagnosis?: string;
  workDescription?: string;
  workPerformed?: string;
  completionNotes?: string;
  internalNotes?: string;

  progressLogs: IJobProgress[];

  startedAt?: Date | null;
  completedAt?: Date | null;

  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;

  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;
}

const progressSchema = new Schema<IJobProgress>(
  {
    status: {
      type: String,
      enum: JOB_CARD_STATUSES,
      required: true
    },

    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const jobCardSchema = new Schema<IJobCard>(
  {
    jobCardCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
      index: true
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true
    },

    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true
    },

    technicianId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      index: true
    },

    status: {
      type: String,
      enum: JOB_CARD_STATUSES,
      default: "Open",
      required: true,
      index: true
    },

    priority: {
      type: String,
      enum: JOB_CARD_PRIORITIES,
      default: "Normal",
      required: true,
      index: true
    },

    issueDescription: {
      type: String,
      trim: true,
      maxlength: 3000
    },

    diagnosis: {
      type: String,
      trim: true,
      maxlength: 5000
    },

    workDescription: {
      type: String,
      trim: true,
      maxlength: 5000
    },

    workPerformed: {
      type: String,
      trim: true,
      maxlength: 5000
    },

    completionNotes: {
      type: String,
      trim: true,
      maxlength: 3000
    },

    internalNotes: {
      type: String,
      trim: true,
      maxlength: 5000
    },

    progressLogs: {
      type: [progressSchema],
      default: []
    },

    startedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },

    deletedAt: {
      type: Date,
      default: null
    },

    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

jobCardSchema.index({
  technicianId: 1,
  status: 1,
  createdAt: -1
});

jobCardSchema.index({
  customerId: 1,
  createdAt: -1
});

jobCardSchema.index({
  status: 1,
  priority: 1,
  isDeleted: 1
});

jobCardSchema.index({
  createdAt: -1
});

export const JobCard: mongoose.Model<IJobCard> =
  (mongoose.models.JobCard as mongoose.Model<IJobCard> | undefined) ??
  mongoose.model<IJobCard>("JobCard", jobCardSchema);
