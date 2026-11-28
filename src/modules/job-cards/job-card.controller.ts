
import type {
  Request,
  Response,
  NextFunction
} from "express";

import * as jobCardService from "./job-card.service.js";
import {
  getRequiredParam,
  getValidatedQuery
} from "../../shared/utils/request.js";
import { jobCardListQuerySchema } from "./job-card.validation.js";

import type {
  CreateJobCardInput,
  UpdateJobCardInput,
  UpdateJobCardStatusInput,
  AssignJobTechnicianInput,
  AddJobProgressInput,
} from "./job-card.types.js";

export async function createJobCardController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.createJobCard(
      req.body as CreateJobCardInput,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Job card created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function listJobCardsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.listJobCards(
      getValidatedQuery(req, jobCardListQuerySchema)
    );

    res.status(200).json({
      success: true,
      data: result.jobCards,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

export async function getJobCardController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.getJobCardById(
      getRequiredParam(req, "id")
    );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function updateJobCardController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.updateJobCard(
      getRequiredParam(req, "id"),
      req.body as UpdateJobCardInput,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Job card updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function updateJobCardStatusController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.updateJobCardStatus(
      getRequiredParam(req, "id"),
      req.body as UpdateJobCardStatusInput,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Job card status updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function assignJobTechnicianController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.assignJobTechnician(
      getRequiredParam(req, "id"),
      req.body as AssignJobTechnicianInput,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Technician assigned successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function addJobProgressController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.addJobProgress(
      getRequiredParam(req, "id"),
      req.body as AddJobProgressInput,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      message: "Job progress added successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteJobCardController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await jobCardService.deleteJobCard(
      req.params.id as string,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Job card archived successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
}
