import { z } from 'zod';

export const bookingSchema = z.object({
  courtId: z.string().min(1, 'Debes seleccionar una cancha'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora inválido (HH:MM)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora inválido (HH:MM)'),
  clientName: z.string().min(2, 'El nombre del cliente es obligatorio'),
  clientPhone: z
    .string()
    .min(8, 'Ingresá un teléfono de contacto válido')
    .regex(/^\+?[\d\s\-()]+$/, 'Formato de teléfono inválido')
    .refine((val) => (val.match(/\d/g) || []).length >= 7, {
      message: 'El teléfono debe contener al menos 7 dígitos numéricos',
    }),
  totalPrice: z.number().positive('El precio debe ser mayor a 0'),
  status: z.enum(['confirmed', 'cancelled', 'completed']).default('confirmed'),
  paymentStatus: z.enum(['pending', 'deposit_paid', 'fully_paid']).default('pending'),
  depositAmount: z.number().min(0, 'La seña no puede ser negativa').default(0),
  notes: z.string().max(200, 'La nota no puede superar los 200 caracteres').optional(),
}).refine((data) => data.depositAmount <= data.totalPrice, {
  message: 'La seña no puede ser mayor que el precio total',
  path: ['depositAmount'],
});;

export type BookingInput = z.infer<typeof bookingSchema>;