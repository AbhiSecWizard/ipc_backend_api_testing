
import type { Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";

import * as feedbackService from "./feedback.service.js";

import type {
  FeedbackQuery,
  UpdateFeedbackInput
} from "./feedback.types.js";

function getUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(
      "Authentication required",
      401,
      "UNAUTHENTICATED"
    );
  }

  return req.user.id;
}

export const createFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const feedback = await feedbackService.createFeedback(
      req.body,
      getUserId(req)
    );

    res.status(201).json({
      success: true,
      message: "Feedback created successfully",
      data: { feedback }
    });
  }
);

export const listFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const query = req.query as unknown as FeedbackQuery;

    const result = await feedbackService.listFeedback(query);

    res.status(200).json({
      success: true,
      data: result.feedback,
      pagination: result.pagination
    });
  }
);

export const getFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const feedback = await feedbackService.getFeedbackById(
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: { feedback }
    });
  }
);

export const updateFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const feedback = await feedbackService.updateFeedback(
      req.params.id,
      req.body as UpdateFeedbackInput,
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: "Feedback updated successfully",
      data: { feedback }
    });
  }
);

export const getFeedbackSummary = asyncHandler(
  async (_req: Request, res: Response) => {
    const summary =
      await feedbackService.getFeedbackSummary();

    res.status(200).json({
      success: true,
      data: summary
    });
  }
);

export const archiveFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await feedbackService.archiveFeedback(
      req.params.id,
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: "Feedback archived successfully",
      data: result
    });
  }
);
