import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { UserInput } from '@/schemas/user.schema';

const { findMock, findOneMock, findByIdAndUpdateMock, saveMock, userCtor, hashMock } =
  vi.hoisted(() => ({
    findMock: vi.fn(),
    findOneMock: vi.fn(),
    findByIdAndUpdateMock: vi.fn(),
    saveMock: vi.fn(),
    userCtor: vi.fn(),
    hashMock: vi.fn(),
  }));

vi.mock('@/models/User', () => {
  const User = Object.assign(
    function (this: unknown, data: unknown) {
      userCtor(data);
      return { save: saveMock };
    },
    { find: findMock, findOne: findOneMock, findByIdAndUpdate: findByIdAndUpdateMock }
  );
  return { User };
});

vi.mock('bcryptjs', () => ({
  default: { hash: hashMock, compare: vi.fn() },
}));

import { getUsers, createUser, desactivateUser } from '@/services/userService';

const ADMIN_DENIED =
  'Acceso denegado: Solo los administradores pueden gestionar el personal.';
const PREVIEW_DENIED =
  'Modo Preview: No tenés permisos para crear o modificar usuarios.';

const userInput: UserInput = {
  name: 'Ana',
  email: 'ANA@TEST.COM',
  password: 'secret123',
  role: 'admin',
  isActive: true,
};

const nonAdminRoles: (string | undefined)[] = ['staff', undefined];

function usersChain(result: unknown) {
  return {
    select: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(result),
      }),
    }),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('userService - getUsers', () => {
  it('devuelve la lista sin password para admin', async () => {
    const users = [{ _id: 'u1', name: 'A', email: 'a@test.com', role: 'admin' }];
    findMock.mockReturnValue(usersChain(users));

    await expect(getUsers('admin')).resolves.toBe(users);
    expect(findMock).toHaveBeenCalledWith({});
  });

  it('rechaza preview con mensaje específico', async () => {
    await expect(getUsers('preview')).rejects.toThrow(PREVIEW_DENIED);
    expect(findMock).not.toHaveBeenCalled();
  });

  it.each(nonAdminRoles)('rechaza el rol %s', async (role) => {
    await expect(getUsers(role)).rejects.toThrow(ADMIN_DENIED);
    expect(findMock).not.toHaveBeenCalled();
  });
});

describe('userService - createUser', () => {
  it('hashea la contraseña y no la devuelve en la respuesta', async () => {
    findOneMock.mockResolvedValue(null);
    hashMock.mockResolvedValue('hashed_pw');
    saveMock.mockResolvedValue({
      toObject: () => ({
        _id: 'u1',
        name: 'Ana',
        email: 'ana@test.com',
        role: 'admin',
        isActive: true,
        password: 'hashed_pw',
      }),
    });

    const result = await createUser(userInput, 'admin');

    expect(findOneMock).toHaveBeenCalledWith({ email: 'ana@test.com' });
    expect(hashMock).toHaveBeenCalledWith('secret123', 10);
    expect(userCtor).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@test.com', password: 'hashed_pw' })
    );
    expect((result as { password?: string }).password).toBeUndefined();
  });

  it('rechaza un correo ya registrado', async () => {
    findOneMock.mockResolvedValue({ _id: 'existing' });

    await expect(createUser(userInput, 'admin')).rejects.toThrow(
      'Ya existe un usuario registrado con este correo electrónico.'
    );
    expect(hashMock).not.toHaveBeenCalled();
  });

  it('rechaza preview con mensaje específico', async () => {
    await expect(createUser(userInput, 'preview')).rejects.toThrow(PREVIEW_DENIED);
    expect(findOneMock).not.toHaveBeenCalled();
  });

  it.each(nonAdminRoles)('rechaza el rol %s', async (role) => {
    await expect(createUser(userInput, role)).rejects.toThrow(ADMIN_DENIED);
    expect(findOneMock).not.toHaveBeenCalled();
  });
});

describe('userService - desactivateUser', () => {
  it('bloquea la auto-desactivación', async () => {
    await expect(desactivateUser('u1', 'admin', 'u1')).rejects.toThrow(
      'No podés desactivar tu propia cuenta de administrador.'
    );
    expect(findByIdAndUpdateMock).not.toHaveBeenCalled();
  });

  it('desactiva a otro usuario', async () => {
    const updated = { _id: 'u2', isActive: false };
    findByIdAndUpdateMock.mockReturnValue({
      select: vi.fn().mockResolvedValue(updated),
    });

    await expect(desactivateUser('u2', 'admin', 'u1')).resolves.toBe(updated);
    expect(findByIdAndUpdateMock).toHaveBeenCalledWith(
      'u2',
      { $set: { isActive: false } },
      { new: true }
    );
  });

  it('lanza error si no encuentra el usuario', async () => {
    findByIdAndUpdateMock.mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    await expect(desactivateUser('nope', 'admin', 'u1')).rejects.toThrow(
      'No se encontró el usuario especificado.'
    );
  });

  it('rechaza preview con mensaje específico', async () => {
    await expect(desactivateUser('u2', 'preview', 'u1')).rejects.toThrow(PREVIEW_DENIED);
  });

  it.each(nonAdminRoles)('rechaza el rol %s', async (role) => {
    await expect(desactivateUser('u2', role, 'u1')).rejects.toThrow(ADMIN_DENIED);
  });
});
