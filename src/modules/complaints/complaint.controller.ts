
import type { Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";

import * as complaintService from "./complaint.service.js";

import type {
  ComplaintQuery,
  UpdateComplaintInput,
  UpdateComplaintStatusInput,
  AssignComplaintInput,
  AddComplaintTimelineInput
} from "./complaint.types.js";

function getUser(req: Request) {
  if (!req.user?.id) {
    throw new AppError(
      "Authentication required",
      401,
      "UNAUTHENTICATED"
    );
  }

  return req.user;
}

export const createComplaint = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getUser(req);

    const complaint = await complaintService.createComplaint(
      req.body,
      user.id,
      user.name
    );

    res.status(201).json({
      success: true,
      message: "Complaint created successfully",
      data: { complaint }
    });
  }
);

export const listComplaints = asyncHandler(
  async (req: Request, res: Response) => {
    const query = req.query as unknown as ComplaintQuery;

    const result = await complaintService.listComplaints(query);

    res.status(200).json({
      success: true,
      data: result.complaints,
      stats: result.stats,
      pagination: result.pagination
    });
  }
);

export const getComplaint = asyncHandler(
  async (req: Request, res: Response) => {
    const complaint = await complaintService.getComplaintById(
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: { complaint }
    });
  }
);

export const updateComplaint = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getUser(req);

    const complaint = await complaintService.updateComplaint(
      req.params.id,
      req.body as UpdateComplaintInput,
      user.id
    );

    res.status(200).json({
      success: true,
      message: "Complaint updated successfully",
      data: { complaint }
    });
  }
);

export const updateComplaintStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getUser(req);

    const complaint = await complaintService.updateComplaintStatus(
      req.params.id,
      req.body as UpdateComplaintStatusInput,
      user.id,
      user.name
    );

    res.status(200).json({
      success: true,
      message: "Complaint status updated successfully",
      data: { complaint }
    });
  }
);

export const assignComplaint = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getUser(req);

    const complaint = await complaintService.assignComplaint(
      req.params.id,
      req.body as AssignComplaintInput,
      user.id,
      user.name
    );

    res.status(200).json({
      success: true,
      message: "Complaint assignment updated successfully",
      data: { complaint }
    });
  }
);

export const addComplaintTimeline = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getUser(req);

    const complaint = await complaintService.addComplaintTimeline(
      req.params.id,
      req.body as AddComplaintTimelineInput,
      user.id,
      user.name
    );

    res.status(201).json({
      success: true,
      message: "Complaint timeline entry added successfully",
      data: { complaint }
    });
  }
);

export const customerComplaintHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    const result =
      await complaintService.getCustomerComplaintHistory(
        req.params.customerId,
        page,
        limit
      );

    res.status(200).json({
      success: true,
      data: result.complaints,
      pagination: result.pagination
    });
  }
);

export const archiveComplaint = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getUser(req);

    const result = await complaintService.archiveComplaint(
      req.params.id,
      user.id
    );

    res.status(200).json({
      success: true,
      message: "Complaint archived successfully",
      data: result
    });
  }
);
