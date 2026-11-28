import { Router } from "express";
import mongoose from "mongoose";

import authRoutes from "../modules/auth/auth.routes.js";
import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";
import customerRoutes from "../modules/customers/customer.routes.js";
import productRoutes from "../modules/products/product.routes.js";
import productTypeRoutes from "../modules/product-types/product-type.routes.js";
import serviceRoutes from "../modules/services/service.routes.js";
import bookingRoutes from "../modules/bookings/booking.routes.js";
import technicianRoutes from "../modules/technicians/technicians.routes.js";
import jobCardRoutes from "../modules/job-cards/job-card.routes.js";
import complaintRoutes from "../modules/complaints/complaint.routes.js";
import feedbackRoutes from "../modules/feedback/feedback.routes.js";
import inventoryRoutes from "../modules/inventory/inventory.routes.js";
import supplierRoutes from "../modules/suppliers/supplier.routes.js";
import purchaseRoutes from "../modules/purchases/purchase.routes.js";
import invoiceRoutes from "../modules/invoices/invoice.routes.js";
import paymentRoutes from "../modules/payments/payment.routes.js";
import expenseRoutes from "../modules/expenses/expense.routes.js";
import financeRoutes from "../modules/finance/finance.routes.js";
import departmentRoutes from "../modules/departments/department.routes.js";
import hrmsEmployeeRoutes from "../modules/employees/hrms-employee.routes.js";
import attendanceRoutes from "../modules/attendance/attendance.routes.js";
import leaveRoutes from "../modules/leaves/leave.routes.js";
import payrollRoutes from "../modules/payroll/payroll.routes.js";
import performanceRoutes from "../modules/performance/performance.routes.js";
import documentRoutes from "../modules/documents/document.routes.js";
import settingRoutes from "../modules/settings/setting.routes.js";
import roleRoutes from "../modules/roles/role.routes.js";
import activityLogRoutes from "../modules/activity-logs/activity-log.routes.js";
import notificationRoutes from "../modules/notifications/notification.routes.js";
import reportRoutes from "../modules/reports/report.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? "healthy" : "unhealthy",
    service: "Pest Control ERP API",
    database: connected ? "connected" : "disconnected",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/customers", customerRoutes);
router.use("/products", productRoutes);
router.use("/product-types", productTypeRoutes);
router.use("/services", serviceRoutes);
router.use("/bookings", bookingRoutes);
router.use("/technicians", technicianRoutes);
router.use("/job-cards", jobCardRoutes);
router.use("/complaints", complaintRoutes);
router.use("/feedback", feedbackRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/suppliers", supplierRoutes);
router.use("/purchases", purchaseRoutes);
router.use("/invoices", invoiceRoutes);
router.use("/payments", paymentRoutes);
router.use("/expenses", expenseRoutes);
router.use("/finance", financeRoutes);
router.use("/departments", departmentRoutes);
router.use("/hrms/employees", hrmsEmployeeRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/leaves", leaveRoutes);
router.use("/payroll", payrollRoutes);
router.use("/performance", performanceRoutes);
router.use("/documents", documentRoutes);
router.use("/settings", settingRoutes);
router.use("/roles", roleRoutes);
router.use("/activity-logs", activityLogRoutes);
router.use("/notifications", notificationRoutes);
router.use("/reports", reportRoutes);

export default router;
