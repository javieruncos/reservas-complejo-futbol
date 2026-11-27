'use server';

import { getUsers, createUser, desactivateUser } from '@/services/userService';
import { userSchema, UserInput } from '@/schemas/user.schema';
import { revalidatePath } from 'next/cache';

type ActionResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string | Record<string, string[]> };

export async function getUsersAction() {
  try {
    const users = await getUsers();
    return { success: true, data: JSON.parse(JSON.stringify(users)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al listar los usuarios.' };
  }
}

export async function createUserAction(formData: UserInput): Promise<ActionResponse<any>> {
  const result = userSchema.safeParse(formData);

  if (!result.success) {
    const fieldErrors = result.error.issues.reduce((acc, issue) => {
      const path = issue.path.join('.') || 'root';
      if (!acc[path]) acc[path] = [];
      acc[path].push(issue.message);
      return acc;
    }, {} as Record<string, string[]>);

    return { success: false, error: fieldErrors };
  }

  try {
    const newUser = await createUser(result.data);
    revalidatePath('/admin/users');
    return { success: true, data: JSON.parse(JSON.stringify(newUser)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al crear el usuario.' };
  }
}

export async function deactivateUserAction(id: string) {
  try {
    const deactivated = await desactivateUser(id);
    revalidatePath('/admin/users');
    return { success: true, data: JSON.parse(JSON.stringify(deactivated)) };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al dar de baja al usuario.' };
  }
}