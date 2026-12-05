import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import type { JWTPayload } from '@/lib/auth';

const SECRET = 'test_secret_key_2026';

const { cookiesMock, cookieStore } = vi.hoisted(() => {
  const store = {
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  };
  return { cookiesMock: vi.fn(), cookieStore: store };
});

vi.mock('next/headers', () => ({
  cookies: cookiesMock,
}));

import { signToken, verifyToken, getCurrentUser } from '@/lib/auth';

const adminPayload: JWTPayload = {
  userId: 'admin_1',
  email: 'admin@test.com',
  role: 'admin',
};

const staffPayload: JWTPayload = {
  userId: 'staff_1',
  email: 'staff@test.com',
  role: 'staff',
};

const previewPayload: JWTPayload = {
  userId: 'preview_1',
  email: 'preview@test.com',
  role: 'preview',
  demoSessionId: 'demo_abc123',
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('signToken / verifyToken', () => {
  it.each([
    ['admin', adminPayload],
    ['staff', staffPayload],
    ['preview', previewPayload],
  ])('firma y verifica un payload de rol %s', (_label, payload) => {
    const token = signToken(payload);
    expect(typeof token).toBe('string');
    expect(verifyToken(token)).toMatchObject(payload);
  });

  it('conserva demoSessionId para tokens de preview', () => {
    const token = signToken(previewPayload, '30m');
    expect(verifyToken(token)?.demoSessionId).toBe('demo_abc123');
  });

  it('devuelve null ante un token manipulado', () => {
    const token = signToken(adminPayload);
    expect(verifyToken(`${token}x`)).toBeNull();
  });

  it('devuelve null si la firma fue generada con otro secreto', () => {
    const token = jwt.sign(adminPayload, 'otro_secreto');
    expect(verifyToken(token)).toBeNull();
  });

  it('devuelve null ante un token expirado', () => {
    const expired = jwt.sign(
      { ...adminPayload, exp: Math.floor(Date.now() / 1000) - 60 },
      SECRET
    );
    expect(verifyToken(expired)).toBeNull();
  });

  it('firma con expiración de 30 minutos cuando se solicita', () => {
    const decoded = jwt.decode(signToken(adminPayload, '30m')) as { iat: number; exp: number };
    expect(decoded.exp - decoded.iat).toBe(30 * 60);
  });

  it('usa 8 horas de expiración por defecto', () => {
    const decoded = jwt.decode(signToken(adminPayload)) as { iat: number; exp: number };
    expect(decoded.exp - decoded.iat).toBe(8 * 60 * 60);
  });
});

describe('getCurrentUser', () => {
  beforeEach(() => {
    cookiesMock.mockResolvedValue(cookieStore);
  });

  it('devuelve null si no existe la cookie auth_token', async () => {
    cookieStore.get.mockReturnValue(undefined);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(cookieStore.get).toHaveBeenCalledWith('auth_token');
  });

  it('devuelve el payload cuando la cookie contiene un token válido', async () => {
    cookieStore.get.mockReturnValue({ value: signToken(previewPayload, '30m') });
    await expect(getCurrentUser()).resolves.toMatchObject(previewPayload);
  });
});
