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
  const cookieStore = await cookies();

  let sessionData: JWTPayload;
  let tokenExpiresIn: string;
  let cookieMaxAge: number;

  // CASO A: Acceso directo en Modo Preview (Reclutador)
  if (formData.isPreview) {
    sessionData = {
      userId: 'preview_user_id',
      email: 'reclutador@preview.com',
      role: 'preview',
      demoSessionId: `demo_${Math.random().toString(36).substring(2, 9)}`,
    };
    tokenExpiresIn = '30m';
    cookieMaxAge = 60 * 30; // 30 minutos (sincronizado con el TTL de MongoDB)
  } 
  // CASO B: Acceso con credenciales reales (Admin / Staff)
  else {
    await connectDB();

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
    tokenExpiresIn = '8h';
    cookieMaxAge = 60 * 60 * 8; // 8 horas
  }

  // Firmamos el token de forma síncrona con jsonwebtoken
  const token = signToken(sessionData, tokenExpiresIn);

  // Guardamos el JWT en una cookie HttpOnly
  cookieStore.set('auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: cookieMaxAge,
    path: '/',
  });

  return { success: true, role: sessionData.role };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');
  redirect('/login');
}