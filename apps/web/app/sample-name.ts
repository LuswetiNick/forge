import { z } from "zod";

export const sampleNameSchema = z.string()
  .trim()
  .min(3, "Enter at least 3 characters.")
  .max(32, "Enter no more than 32 characters.");
