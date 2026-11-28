import { z } from "zod";

export const reportQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  format: z.enum(["json", "csv"]).default("json")
}).refine(
  data => !data.from || !data.to || data.to >= data.from,
  {
    message: "End date must be after start date",
    path: ["to"]
  }
);