import mongoose, { Schema, type InferSchemaType } from "mongoose";

const goalSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "completed"],
      default: "not_started"
    }
  },
  { _id: true }
);

const performanceReviewSchema = new Schema(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      index: true
    },
    reviewer: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },
    reviewPeriodStart: { type: Date, required: true },
    reviewPeriodEnd: { type: Date, required: true },
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    qualityOfWork: { type: Number, min: 1, max: 5 },
    productivity: { type: Number, min: 1, max: 5 },
    communication: { type: Number, min: 1, max: 5 },
    teamwork: { type: Number, min: 1, max: 5 },
    strengths: { type: String, trim: true, maxlength: 2000 },
    improvementAreas: { type: String, trim: true, maxlength: 2000 },
    reviewerComments: { type: String, trim: true, maxlength: 3000 },
    employeeComments: { type: String, trim: true, maxlength: 3000 },
    goals: { type: [goalSchema], default: [] },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      index: true
    },
    publishedAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

performanceReviewSchema.index({
  employee: 1,
  reviewPeriodStart: 1,
  reviewPeriodEnd: 1
});

export type PerformanceReviewDocument =
  InferSchemaType<typeof performanceReviewSchema>;

export const PerformanceReview: mongoose.Model<PerformanceReviewDocument> =
  (mongoose.models.PerformanceReview as mongoose.Model<PerformanceReviewDocument> | undefined) ??
  mongoose.model<PerformanceReviewDocument>(
    "PerformanceReview",
    performanceReviewSchema
  );