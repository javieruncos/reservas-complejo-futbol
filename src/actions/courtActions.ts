'use server';

import { createCourt, getActiveCourts, updateCourt, desactivateCourt } from '@/services/courtService';
import { courtSchema, CourtInput } from '@/schemas/court.schema';
import { getCurrentUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

type ActionResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string | Record<string, string[]> };

function formatZodErrors(issues: any[]): Record<string, string[]> {
  return issues.reduce((acc, issue) => {
    const path = issue.path.join('.') || 'root';
    if (!acc[path]) acc[path] = [];
    acc[path].push(issue.message);
    return acc;
  }, {} as Record<string, string[]>);
}

export async function createCourtAction(formData: CourtInput): Promise<ActionResponse<any>> {
  const result = courtSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: formatZodErrors(result.error.issues) };
  }

  try {
    const user = await getCurrentUser();
    const newCourt = await createCourt(result.data, user?.role);
    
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
    return { success: false, error: formatZodErrors(result.error.issues) };
  }

  try {
    const user = await getCurrentUser();
    const updated = await updateCourt(result.data, id, user?.role);
    
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al actualizar la cancha.' };
  }
}

export async function deactivateCourtAction(id: string) {
  try {
    const user = await getCurrentUser();
    const deactivated = await desactivateCourt(id, user?.role);
    
    revalidatePath('/admin/courts');
    return { success: true, data: JSON.parse(JSON.stringify(deactivated)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al desactivar la cancha.' };
  }
}