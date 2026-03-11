import { z } from "zod";

export const updateUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  city: z.string().min(1, "City is required").max(100),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
