import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.middleware.js";
import {
  createAttendance,
  listAttendance,
  getAttendance,
  updateAttendance,
  checkIn,
  checkOut,
  attendanceSummary,
  deleteAttendance
} from "./attendance.controller.js";
import {
  createAttendanceSchema,
  updateAttendanceSchema,
  attendanceQuerySchema,
  attendanceIdSchema,
  attendanceCheckInSchema,
  attendanceCheckOutSchema
} from "./attendance.validation.js";

const router = Router();

router.use(authMiddleware);

router.get("/summary", attendanceSummary);
router.get("/", validateQuery(attendanceQuerySchema), listAttendance);
router.post("/", validateBody(createAttendanceSchema), createAttendance);
router.post("/check-in", validateBody(attendanceCheckInSchema), checkIn);
router.post("/check-out", validateBody(attendanceCheckOutSchema), checkOut);
router.get("/:id", validateParams(attendanceIdSchema), getAttendance);
router.patch("/:id", validateParams(attendanceIdSchema), validateBody(updateAttendanceSchema), updateAttendance);
router.delete("/:id", validateParams(attendanceIdSchema), deleteAttendance);

export default router;