import { z } from 'zod';

export const bookingSchema = z.object({
  courtId: z.string().min(1, 'Debes seleccionar una cancha'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora inválido (HH:MM)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora inválido (HH:MM)'),
  clientName: z.string().min(2, 'El nombre del cliente es obligatorio'),
  clientPhone: z.string().min(8, 'Ingresá un teléfono de contacto válido'),
  totalPrice: z.number().positive('El precio debe ser mayor a 0'),
  status: z.enum(['confirmed', 'cancelled', 'completed']).default('confirmed'),
  paymentStatus: z.enum(['pending', 'deposit_paid', 'fully_paid']).default('pending'),
  notes: z.string().max(200, 'La nota no puede superar los 200 caracteres').optional(),
});

export type BookingInput = z.infer<typeof bookingSchema>;