import { z } from "zod";

const addressSchema = z.object({
  addressLine1: z.string().trim().max(200).optional(),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(100).optional()
});

export const updateSettingsSchema = z.object({
  company: z.object({
    name: z.string().trim().max(150).optional(),
    legalName: z.string().trim().max(150).optional(),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().trim().max(30).optional(),
    website: z.string().url().optional().or(z.literal("")),
    gstin: z.string().trim().max(20).optional(),
    pan: z.string().trim().max(20).optional(),
    address: addressSchema.optional(),
    logoUrl: z.string().url().optional().or(z.literal(""))
  }).optional(),

  general: z.object({
    timezone: z.string().trim().min(1).max(100).optional(),
    currency: z.string().trim().length(3).optional(),
    dateFormat: z.string().trim().max(30).optional(),
    financialYearStartMonth: z.number().int().min(1).max(12).optional()
  }).optional(),

  invoice: z.object({
    prefix: z.string().trim().max(20).optional(),
    nextNumber: z.number().int().min(1).optional(),
    defaultDueDays: z.number().int().min(0).max(365).optional(),
    defaultTerms: z.string().max(3000).optional(),
    defaultNotes: z.string().max(3000).optional()
  }).optional(),

  attendance: z.object({
    workStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    workEndTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    lateAfter: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    halfDayHours: z.number().min(0).max(24).optional(),
    fullDayHours: z.number().min(0).max(24).optional()
  }).optional(),

  notifications: z.object({
    emailEnabled: z.boolean().optional(),
    inAppEnabled: z.boolean().optional(),
    bookingNotifications: z.boolean().optional(),
    paymentNotifications: z.boolean().optional(),
    complaintNotifications: z.boolean().optional(),
    hrNotifications: z.boolean().optional()
  }).optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one settings section must be provided"
});