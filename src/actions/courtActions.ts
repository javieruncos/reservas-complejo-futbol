'use server';

import { createCourt, getActiveCourts, updateCourt, desactivateCourt } from '@/services/courtService';
import { courtSchema, CourtInput } from '@/schemas/court.schema';
import { revalidatePath } from 'next/cache';

type ActionResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string | Record<string, string[]> };

export async function createCourtAction(formData: CourtInput): Promise<ActionResponse<any>> {
  const result = courtSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: result.error.flatten().fieldErrors };
  }

  try {
    const newCourt = await createCourt(result.data);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(newCourt)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al crear la cancha.' };
  }
}

export async function getCourtsAction() {
  try {
    const courts = await getActiveCourts();
    return { success: true, data: JSON.parse(JSON.stringify(courts)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al listar las canchas.' };
  }
}

export async function updateCourtAction(id: string, formData: CourtInput): Promise<ActionResponse<any>> {
  const result = courtSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: result.error.flatten().fieldErrors };
  }

  try {
    const updated = await updateCourt(result.data, id);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al actualizar la cancha.' };
  }
}

export async function deactivateCourtAction(id: string) {
  try {
    const deactivated = await desactivateCourt(id);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(deactivated)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al desactivar la cancha.' };
  }
}