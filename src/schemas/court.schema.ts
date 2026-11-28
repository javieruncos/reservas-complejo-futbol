import { z } from 'zod';

export const courtSchema = z.object({
  name: z.string().min(1, 'El nombre de la cancha es obligatorio'),
  type: z.enum(['Fútbol 5', 'Fútbol 7', 'Fútbol 9'], {
    message:"Selecciona un tipo de Cancha Valido",
  }),
  surface: z.string().min(1, 'El tipo de superficie es obligatorio'),
  isCovered: z.boolean().default(false),
  pricePerHour: z.number().positive('El precio por hora debe ser mayor a 0'),
  isActive: z.boolean().default(true),
});

export type CourtInput = z.infer<typeof courtSchema>;