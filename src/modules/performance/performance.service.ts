import { Types } from "mongoose";
import { PerformanceReview } from "../../database/models/performance-review.model.js";
import { Employee } from "../../database/models/employee.model.js";
import { AppError } from "../../shared/errors/app-error.js";

export class PerformanceService {
  static async create(data: any, userId: string) {
    if (data.employeeId === data.reviewerId) {
      throw new AppError("An employee cannot review themselves", 400);
    }

    const [employee, reviewer] = await Promise.all([
      Employee.findOne({ _id: data.employeeId, isDeleted: false }),
      Employee.findOne({ _id: data.reviewerId, isDeleted: false, status: "Active" })
    ]);

    if (!employee) throw new AppError("Employee not found", 404);
    if (!reviewer) throw new AppError("Active reviewer not found", 404);

    const existing = await PerformanceReview.findOne({
      employee: employee._id,
      reviewPeriodStart: data.reviewPeriodStart,
      reviewPeriodEnd: data.reviewPeriodEnd
    });

    if (existing) {
      throw new AppError("A review already exists for this employee and period", 409);
    }

    return PerformanceReview.create({
      employee: employee._id,
      reviewer: reviewer._id,
      reviewPeriodStart: data.reviewPeriodStart,
      reviewPeriodEnd: data.reviewPeriodEnd,
      overallRating: data.overallRating,
      qualityOfWork: data.qualityOfWork,
      productivity: data.productivity,
      communication: data.communication,
      teamwork: data.teamwork,
      strengths: data.strengths,
      improvementAreas: data.improvementAreas,
      reviewerComments: data.reviewerComments,
      goals: data.goals,
      createdBy: new Types.ObjectId(userId)
    });
  }

  static async list(query: any) {
    const filter: Record<string, any> = {};

    if (query.employeeId) filter.employee = query.employeeId;
    if (query.reviewerId) filter.reviewer = query.reviewerId;
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      PerformanceReview.find(filter)
        .populate("employee", "employeeCode name department designation")
        .populate("reviewer", "employeeCode name")
        .sort({ reviewPeriodEnd: -1 })
        .skip(skip)
        .limit(query.limit),
      PerformanceReview.countDocuments(filter)
    ]);

    return {
      items,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        pages: Math.ceil(total / query.limit)
      }
    };
  }

  static async getById(id: string) {
    const review = await PerformanceReview.findById(id)
      .populate("employee", "employeeCode name department designation")
      .populate("reviewer", "employeeCode name");

    if (!review) throw new AppError("Performance review not found", 404);
    return review;
  }

  static async update(id: string, data: any) {
    const review = await PerformanceReview.findById(id);

    if (!review) throw new AppError("Performance review not found", 404);
    if (review.status !== "draft") {
      throw new AppError("Published reviews cannot be edited", 400);
    }

    Object.assign(review, data);
    await review.save();

    return review;
  }

  static async publish(id: string) {
    const review = await PerformanceReview.findById(id);

    if (!review) throw new AppError("Performance review not found", 404);
    if (review.status !== "draft") {
      throw new AppError("Review is already published", 400);
    }

    review.status = "published";
    review.publishedAt = new Date();

    await review.save();
    return review;
  }

  static async addEmployeeComments(id: string, employeeId: string, comments: string) {
    const review = await PerformanceReview.findById(id);

    if (!review) throw new AppError("Performance review not found", 404);
    if (review.status !== "published") {
      throw new AppError("Employee comments can only be added to published reviews", 400);
    }
    if (review.employee.toString() !== employeeId) {
      throw new AppError("You can only comment on your own performance review", 403);
    }

    review.employeeComments = comments;
    await review.save();

    return review;
  }
}