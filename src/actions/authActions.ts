'use server';

import connectDB from '@/lib/db';
import { User } from '@/models/User';
import { signToken, JWTPayload } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function loginAction(formData: {
  email?: string;
  password?: string;
  isPreview?: boolean;
}) {
  await connectDB();
  const cookieStore = await cookies();

  let sessionData: JWTPayload;

  // CASO A: Acceso directo en Modo Preview (Reclutador)
  if (formData.isPreview) {
    sessionData = {
      userId: 'preview_user_id',
      email: 'reclutador@preview.com',
      role: 'preview',
      demoSessionId: `demo_${Math.random().toString(36).substring(2, 9)}`,
    };
  } 
  // CASO B: Acceso con credenciales reales (Admin / Staff)
  else {
    const { email, password } = formData;
    if (!email || !password) {
      return { success: false, error: 'Completá todos los campos.' };
    }

    const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
    if (!user) {
      return { success: false, error: 'Credenciales inválidas o usuario inactivo.' };
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return { success: false, error: 'Credenciales inválidas.' };
    }

    sessionData = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };
  }

  // Firmamos el token de forma síncrona con jsonwebtoken
  const token = signToken(sessionData);

  // Guardamos el JWT en una cookie HttpOnly
  cookieStore.set('auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8, // 8 horas
    path: '/',
  });

  // Si es modo preview, guardamos el demoSessionId en cookie
  if (sessionData.demoSessionId) {
    cookieStore.set('demoSessionId', sessionData.demoSessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 30, // 30 minutos (sincronizado con el TTL de MongoDB)
      path: '/',
    });
  }

  return { success: true, role: sessionData.role };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');
  cookieStore.delete('demoSessionId');
  redirect('/login');
}