import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'clave_secreta_por_defecto_2026';

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'staff' | 'preview';
  demoSessionId?: string;
}

// 1. Firmar y generar el token JWT
export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '1h',
  });
}

// 2. Verificar y decodificar el token
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

// 3. Obtener el usuario autenticado desde las cookies en el servidor
export async function getCurrentUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (!token) return null;

  return verifyToken(token);
}