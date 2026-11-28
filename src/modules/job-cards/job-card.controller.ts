
import type {
  Request,
  Response,
  NextFunction
} from "express";

import * as jobCardService from "./job-card.service.js";

import type {
  CreateJobCardInput,
  UpdateJobCardInput,
  UpdateJobCardStatusInput,
  AssignJobTechnicianInput,
  AddJobProgressInput,
  JobCardQuery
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
      req.query as unknown as JobCardQuery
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
      req.params.id as string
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
      req.params.id as string,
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
      req.params.id as string,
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
      req.params.id as string,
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
      req.params.id as string,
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
