'use server';

import { createCourt, getActiveCourts, getAllCourts, updateCourt, desactivateCourt, activateCourt } from '@/services/courtService';
import { courtSchema, CourtInput } from '@/schemas/court.schema';
import { getCurrentUser } from '@/lib/auth';
import { formatZodErrors, getErrorMessage, type ActionResponse } from '@/lib/action-utils';
import { revalidatePath } from 'next/cache';

export async function createCourtAction(formData: CourtInput): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'No autorizado' };
  }

  const result = courtSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: formatZodErrors(result.error.issues) };
  }

  try {
    const newCourt = await createCourt(result.data, user.role);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(newCourt)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al crear la cancha.') };
  }
}

export async function getCourtsAction(): Promise<ActionResponse<unknown>> {
  try {
    const courts = await getActiveCourts();
    return { success: true, data: JSON.parse(JSON.stringify(courts)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al listar las canchas.') };
  }
}

export async function getAllCourtsAction(): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'No autorizado' };
  }
  try {
    const courts = await getAllCourts();
    return { success: true, data: JSON.parse(JSON.stringify(courts)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al listar todas las canchas.') };
  }
}

export async function updateCourtAction(id: string, formData: CourtInput): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'No autorizado' };
  }

  const result = courtSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: formatZodErrors(result.error.issues) };
  }

  try {
    const updated = await updateCourt(result.data, id, user.role);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al actualizar la cancha.') };
  }
}

export async function deactivateCourtAction(id: string): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'No autorizado' };
  }

  try {
    const deactivated = await desactivateCourt(id, user.role);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(deactivated)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al desactivar la cancha.') };
  }
}

export async function activateCourtAction(id: string): Promise<ActionResponse<unknown>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'No autorizado' };
  }

  try {
    const activated = await activateCourt(id, user.role);
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(activated)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al activar la cancha.') };
  }
}
