
import { z } from "zod";

const dateString = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Date must use YYYY-MM-DD format"
  )
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date");

export const dashboardDateRangeSchema = z
  .object({
    from: dateString.optional(),
    to: dateString.optional()
  })
  .superRefine((value, context) => {
    const hasFrom = Boolean(value.from);
    const hasTo = Boolean(value.to);

    if (hasFrom !== hasTo) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "Both 'from' and 'to' must be provided"
      });
    }

    if (value.from && value.to && value.from > value.to) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["from"],
        message: "'from' must be before or equal to 'to'"
      });
    }
  });

export type DashboardDateRangeQuery = z.infer<
  typeof dashboardDateRangeSchema
>;
