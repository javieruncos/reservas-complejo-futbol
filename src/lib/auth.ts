import jwt, { type SignOptions } from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET no está definido. Configurá la variable de entorno antes de iniciar la aplicación.');
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'staff' | 'preview';
  demoSessionId?: string;
}

// 1. Firmar y generar el token JWT
export function signToken(payload: JWTPayload, expiresIn: string = '8h'): string {
  return jwt.sign(payload, JWT_SECRET as string, {
    expiresIn,
  } as SignOptions);
}

// 2. Verificar y decodificar el token
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET as string) as JWTPayload;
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