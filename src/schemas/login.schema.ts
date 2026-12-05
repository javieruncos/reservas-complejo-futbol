import { z } from "zod";
import { userSchema } from "@/schemas/user.schema";

export const loginSchema = z.object({
  email: z.string().trim().pipe(userSchema.shape.email),
  password: z.string().min(1, "Escribe tu contraseña."),
});

export type LoginInput = z.infer<typeof loginSchema>;