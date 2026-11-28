import type { Request, Response, NextFunction } from "express";
import * as technicianService from "./technicians.service.js";
import type {
  AssignBookingInput,
  CreateTechnicianInput,
  TechnicianQuery,
  UpdateTechnicianInput
} from "./technicians.types.js";
import type { TechnicianAvailability } from "../../database/models/employee.model.js";

export async function createTechnicianController(req: Request, res: Response, next: NextFunction) {
  try {
    const technician = await technicianService.createTechnician(
      req.body as CreateTechnicianInput,
      req.user!.id
    );
    res.status(201).json({ success: true, message: "Technician created successfully", data: technician });
  } catch (error) {
    next(error);
  }
}

export async function listTechniciansController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await technicianService.listTechnicians(req.query as unknown as TechnicianQuery);
    res.status(200).json({ success: true, data: result.technicians, pagination: result.pagination });
  } catch (error) {
    next(error);
  }
}

export async function getTechnicianController(req: Request, res: Response, next: NextFunction) {
  try {
    const technician = await technicianService.getTechnicianById(req.params.id as string);
    res.status(200).json({ success: true, data: technician });
  } catch (error) {
    next(error);
  }
}

export async function updateTechnicianController(req: Request, res: Response, next: NextFunction) {
  try {
    const technician = await technicianService.updateTechnician(
      req.params.id as string,
      req.body as UpdateTechnicianInput,
      req.user!.id
    );
    res.status(200).json({ success: true, message: "Technician updated successfully", data: technician });
  } catch (error) {
    next(error);
  }
}

export async function updateTechnicianAvailabilityController(req: Request, res: Response, next: NextFunction) {
  try {
    const technician = await technicianService.updateTechnicianAvailability(
      req.params.id as string,
      req.body.availability as TechnicianAvailability,
      req.user!.id
    );
    res.status(200).json({ success: true, message: "Technician availability updated successfully", data: technician });
  } catch (error) {
    next(error);
  }
}

export async function assignBookingController(req: Request, res: Response, next: NextFunction) {
  try {
    const booking = await technicianService.assignBookingToTechnician(
      req.params.id as string,
      req.body as AssignBookingInput,
      req.user!.id
    );
    res.status(200).json({ success: true, message: "Technician assigned to booking successfully", data: booking });
  } catch (error) {
    next(error);
  }
}

export async function getTechnicianStatsController(req: Request, res: Response, next: NextFunction) {
  try {
    const stats = await technicianService.getTechnicianStats(req.params.id as string);
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
}

export async function deleteTechnicianController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await technicianService.deleteTechnician(req.params.id as string, req.user!.id);
    res.status(200).json({ success: true, message: "Technician archived successfully", data: result });
  } catch (error) {
    next(error);
  }
}
