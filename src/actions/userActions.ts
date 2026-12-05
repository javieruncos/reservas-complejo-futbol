'use server';

import { getUsers, createUser, desactivateUser } from '@/services/userService';
import { userSchema, UserInput } from '@/schemas/user.schema';
import { getCurrentUser } from '@/lib/auth';
import { formatZodErrors, getErrorMessage, type ActionResponse } from '@/lib/action-utils';
import { revalidatePath } from 'next/cache';

export async function getUsersAction(): Promise<ActionResponse<unknown>> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: 'No autorizado. Iniciá sesión nuevamente.' };
  }

  try {
    const users = await getUsers(currentUser.role);
    return { success: true, data: JSON.parse(JSON.stringify(users)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al listar los usuarios.') };
  }
}

export async function createUserAction(formData: UserInput): Promise<ActionResponse<unknown>> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: 'No autorizado. Iniciá sesión nuevamente.' };
  }

  const result = userSchema.safeParse(formData);

  if (!result.success) {
    return { success: false, error: formatZodErrors(result.error.issues) };
  }

  try {
    // Pasamos el rol del usuario autenticado para que el servicio valide si tiene permisos de admin
    const newUser = await createUser(result.data, currentUser.role);
    revalidatePath('/admin/users');
    return { success: true, data: JSON.parse(JSON.stringify(newUser)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al crear el usuario.') };
  }
}

export async function deactivateUserAction(id: string): Promise<ActionResponse<unknown>> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: 'No autorizado. Iniciá sesión nuevamente.' };
  }

  try {
    // Pasamos el rol y el ID actual para validar permisos y evitar autorebaja
    const deactivated = await desactivateUser(id, currentUser.role, currentUser.userId);
    revalidatePath('/admin/users');
    return { success: true, data: JSON.parse(JSON.stringify(deactivated)) };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, 'Error al dar de baja al usuario.') };
  }
}
