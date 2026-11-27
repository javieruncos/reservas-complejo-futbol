'use server';

import { 
  getBookingsByDate, 
  createBooking, 
  cancelBooking, 
  updateBookingStatus 
} from '@/services/bookingService';
import { bookingSchema, BookingInput } from '@/schemas/booking.schema';
import { revalidatePath } from 'next/cache';

type ActionResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string | Record<string, string[]> };

export async function getBookingsByDateAction(date: string) {
  try {
    const bookings = await getBookingsByDate(date);
    return { success: true, data: JSON.parse(JSON.stringify(bookings)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al obtener la agenda.' };
  }
}

export async function createBookingAction(formData: BookingInput): Promise<ActionResponse<any>> {
  const result = bookingSchema.safeParse(formData);

  if (!result.success) {
    // Mapeo seguro de issues sin usar .flatten()
    const fieldErrors = result.error.issues.reduce((acc, issue) => {
      const path = issue.path.join('.') || 'root';
      if (!acc[path]) acc[path] = [];
      acc[path].push(issue.message);
      return acc;
    }, {} as Record<string, string[]>);

    return { success: false, error: fieldErrors };
  }

  try {
    const newBooking = await createBooking(result.data);
    revalidatePath('/admin/agenda');
    return { success: true, data: JSON.parse(JSON.stringify(newBooking)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al registrar la reserva.' };
  }
}

export async function cancelBookingAction(id: string) {
  try {
    const cancelled = await cancelBooking(id);
    revalidatePath('/admin/agenda');
    return { success: true, data: JSON.parse(JSON.stringify(cancelled)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al cancelar la reserva.' };
  }
}

export async function updateBookingStatusAction(
  id: string, 
  status: 'confirmed' | 'cancelled' | 'completed',
  paymentStatus?: 'pending' | 'deposit_paid' | 'fully_paid'
) {
  try {
    const updated = await updateBookingStatus(id, status, paymentStatus);
    revalidatePath('/admin/agenda');
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al actualizar el estado de la reserva.' };
  }
}