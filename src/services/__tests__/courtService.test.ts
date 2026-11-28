import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CourtInput } from '@/schemas/court.schema';

const { findByIdAndUpdateMock, saveMock, courtCtor } = vi.hoisted(() => ({
  findByIdAndUpdateMock: vi.fn(),
  saveMock: vi.fn(),
  courtCtor: vi.fn(),
}));

vi.mock('@/models/Court', () => {
  const Court = Object.assign(
    function (this: unknown, data: unknown) {
      courtCtor(data);
      return { save: saveMock };
    },
    { findByIdAndUpdate: findByIdAndUpdateMock }
  );
  return { Court };
});

import { createCourt, updateCourt, desactivateCourt } from '@/services/courtService';

const ACCESS_DENIED =
  'Acceso denegado: Solo los administradores pueden gestionar las canchas.';

const courtInput: CourtInput = {
  name: 'Cancha 1',
  type: 'Fútbol 5',
  surface: 'Césped sintético',
  isCovered: false,
  pricePerHour: 15000,
  isActive: true,
};

const nonAdminRoles: (string | undefined)[] = ['preview', 'staff', undefined];

beforeEach(() => {
  vi.resetAllMocks();
});

describe('courtService - guardias de acceso', () => {
  it.each(nonAdminRoles)('createCourt rechaza el rol %s', async (role) => {
    await expect(createCourt(courtInput, role)).rejects.toThrow(ACCESS_DENIED);
    expect(courtCtor).not.toHaveBeenCalled();
  });

  it.each(nonAdminRoles)('updateCourt rechaza el rol %s', async (role) => {
    await expect(updateCourt(courtInput, 'c1', role)).rejects.toThrow(ACCESS_DENIED);
    expect(findByIdAndUpdateMock).not.toHaveBeenCalled();
  });

  it.each(nonAdminRoles)('desactivateCourt rechaza el rol %s', async (role) => {
    await expect(desactivateCourt('c1', role)).rejects.toThrow(ACCESS_DENIED);
    expect(findByIdAndUpdateMock).not.toHaveBeenCalled();
  });
});

describe('courtService - operaciones con rol admin', () => {
  it('createCourt crea y guarda la cancha', async () => {
    const saved = { _id: 'c1', ...courtInput };
    saveMock.mockResolvedValue(saved);

    await expect(createCourt(courtInput, 'admin')).resolves.toBe(saved);
    expect(courtCtor).toHaveBeenCalledWith(courtInput);
  });

  it('updateCourt actualiza por id', async () => {
    const updated = { _id: 'c1', ...courtInput };
    findByIdAndUpdateMock.mockResolvedValue(updated);

    await expect(updateCourt(courtInput, 'c1', 'admin')).resolves.toBe(updated);
    expect(findByIdAndUpdateMock).toHaveBeenCalledWith(
      'c1',
      { $set: courtInput },
      { new: true, runValidators: true }
    );
  });

  it('updateCourt lanza error si no encuentra la cancha', async () => {
    findByIdAndUpdateMock.mockResolvedValue(null);

    await expect(updateCourt(courtInput, 'nope', 'admin')).rejects.toThrow(
      'No se encontró la cancha especificada para actualizar.'
    );
  });

  it('desactivateCourt marca la cancha como inactiva', async () => {
    const deactivated = { _id: 'c1', ...courtInput, isActive: false };
    findByIdAndUpdateMock.mockResolvedValue(deactivated);

    await expect(desactivateCourt('c1', 'admin')).resolves.toBe(deactivated);
    expect(findByIdAndUpdateMock).toHaveBeenCalledWith(
      'c1',
      { $set: { isActive: false } },
      { new: true }
    );
  });

  it('desactivateCourt lanza error si no encuentra la cancha', async () => {
    findByIdAndUpdateMock.mockResolvedValue(null);

    await expect(desactivateCourt('nope', 'admin')).rejects.toThrow(
      'No se encontró la cancha especificada.'
    );
  });
});
