import { z } from 'zod';

export const userSchema = z.object({
  name: z.string().min(2, 'El nombre es obligatorio'),
  email: z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  role: z.enum(['admin', 'staff' ,"preview"]).default('preview'),
  isActive: z.boolean().default(true),
}); 

export type UserInput = z.infer<typeof userSchema>;