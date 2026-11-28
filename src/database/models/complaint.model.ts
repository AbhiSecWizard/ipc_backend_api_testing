
import mongoose, { Schema, Types } from "mongoose";

export const COMPLAINT_CATEGORIES = [
  "Poor Service",
  "Technician Behaviour",
  "Chemical Issue",
  "Incomplete Service",
  "Service Delay",
  "Equipment Issue",
  "Other"
] as const;

export const COMPLAINT_PRIORITIES = [
  "Low",
  "Medium",
  "High"
] as const;

export const COMPLAINT_STATUSES = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed"
] as const;

export const COMPLAINT_TIMELINE_KINDS = [
  "status",
  "internal",
  "note",
  "resolution",
  "followup"
] as const;

export type ComplaintCategory =
  (typeof COMPLAINT_CATEGORIES)[number];

export type ComplaintPriority =
  (typeof COMPLAINT_PRIORITIES)[number];

export type ComplaintStatus =
  (typeof COMPLAINT_STATUSES)[number];

export type ComplaintTimelineKind =
  (typeof COMPLAINT_TIMELINE_KINDS)[number];

export interface IComplaintTimeline {
  text: string;
  kind: ComplaintTimelineKind;
  by: Types.ObjectId;
  byName: string;
  date: string;
  createdAt: Date;
}

export interface IComplaint {
  complaintCode: string;

  customerId: Types.ObjectId;
  bookingId?: Types.ObjectId | null;
  assignedTo?: Types.ObjectId | null;

  subject: string;
  category: ComplaintCategory;
  description: string;
  date: string;

  images: string[];

  priority: ComplaintPriority;
  status: ComplaintStatus;

  resolution?: string;

  timeline: IComplaintTimeline[];

  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;

  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;
}

const complaintTimelineSchema =
  new Schema<IComplaintTimeline>(
    {
      text: {
        type: String,
        required: true,
        trim: true,
        maxlength: 2000
      },

      kind: {
        type: String,
        enum: COMPLAINT_TIMELINE_KINDS,
        required: true
      },

      by: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
      },

      byName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
      },

      date: {
        type: String,
        required: true,
        match: /^\d{4}-\d{2}-\d{2}$/
      },

      createdAt: {
        type: Date,
        default: Date.now
      }
    },
    { _id: true }
  );

const complaintSchema = new Schema<IComplaint>(
  {
    complaintCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true
    },

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
      index: true
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      default: null,
      index: true
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 200
    },

    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: true,
      index: true
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 5000
    },

    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true
    },

    images: {
      type: [String],
      default: []
    },

    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: "Medium",
      required: true,
      index: true
    },

    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: "Open",
      required: true,
      index: true
    },

    resolution: {
      type: String,
      trim: true,
      maxlength: 5000
    },

    timeline: {
      type: [complaintTimelineSchema],
      default: []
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

complaintSchema.index({
  status: 1,
  priority: 1,
  createdAt: -1
});

complaintSchema.index({
  customerId: 1,
  createdAt: -1
});

complaintSchema.index({
  assignedTo: 1,
  status: 1
});

complaintSchema.index({
  category: 1,
  status: 1
});

complaintSchema.index({
  complaintCode: 1,
  isDeleted: 1
});

export const Complaint: mongoose.Model<IComplaint> =
  (mongoose.models.Complaint as mongoose.Model<IComplaint> | undefined) ??
  mongoose.model<IComplaint>("Complaint", complaintSchema);