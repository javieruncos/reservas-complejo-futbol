import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { BookingInput } from '@/schemas/booking.schema';

const { findMock, findOneMock, findOneAndUpdateMock, saveMock, bookingCtor } = vi.hoisted(
  () => ({
    findMock: vi.fn(),
    findOneMock: vi.fn(),
    findOneAndUpdateMock: vi.fn(),
    saveMock: vi.fn(),
    bookingCtor: vi.fn(),
  })
);

vi.mock('@/models/Booking', () => {
  const Booking = Object.assign(
    function (this: unknown, data: unknown) {
      bookingCtor(data);
      return { save: saveMock };
    },
    { find: findMock, findOne: findOneMock, findOneAndUpdate: findOneAndUpdateMock }
  );
  return { Booking };
});

import {
  getBookingsByDate,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  reactivateBooking,
} from '@/services/bookingService';

const bookingInput: BookingInput = {
  courtId: 'court_1',
  date: '2026-11-28',
  startTime: '10:00',
  endTime: '11:00',
  clientName: 'Juan Pérez',
  clientPhone: '1122334455',
  totalPrice: 1000,
  status: 'confirmed',
  paymentStatus: 'pending',
  depositAmount: 0,
};

const bookingDoc = {
  _id: 'b1',
  court: 'court_1',
  date: '2026-11-28',
  startTime: '10:00',
  endTime: '11:00',
};

function findChain(result: unknown) {
  return {
    populate: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(result),
      }),
    }),
  };
}

function updateChain(result: unknown) {
  return { populate: vi.fn().mockResolvedValue(result) };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('createBooking - aislamiento demo/real', () => {
  it('en modo preview agrega demoSessionId y expiresAt a ~30 minutos', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    const before = Date.now();
    await createBooking(bookingInput, 'demo_x');
    const after = Date.now();

    expect(findOneMock).toHaveBeenCalledWith(
      expect.objectContaining({
        demoSessionId: 'demo_x',
        court: 'court_1',
        date: '2026-11-28',
      })
    );

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.demoSessionId).toBe('demo_x');
    expect(arg.expiresAt).toBeInstanceOf(Date);

    const expiresAt = (arg.expiresAt as Date).getTime();
    expect(expiresAt).toBeGreaterThanOrEqual(before + 30 * 60 * 1000 - 1000);
    expect(expiresAt).toBeLessThanOrEqual(after + 30 * 60 * 1000 + 1000);
  });

  it('en modo real no agrega campos demo', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b2' });

    await createBooking(bookingInput);

    expect(findOneMock).toHaveBeenCalledWith(
      expect.objectContaining({
        demoSessionId: { $exists: false },
        isDemoSeed: { $ne: true },
      })
    );

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg).not.toHaveProperty('demoSessionId');
    expect(arg).not.toHaveProperty('expiresAt');
  });

  it('lanza error ante solapamiento y no guarda', async () => {
    findOneMock.mockResolvedValue({ _id: 'existing' });

    await expect(createBooking(bookingInput, 'demo_x')).rejects.toThrow(
      'Ya existe una reserva confirmada o activa en ese horario para esta cancha.'
    );
    expect(saveMock).not.toHaveBeenCalled();
  });
});

describe('getBookingsByDate - filtros de aislamiento', () => {
  it('modo preview incluye semillas y la propia sesión', async () => {
    findMock.mockReturnValue(findChain([]));

    await getBookingsByDate('2026-11-28', 'demo_x');

    expect(findMock).toHaveBeenCalledWith({
      date: '2026-11-28',
      $or: [{ isDemoSeed: true }, { demoSessionId: 'demo_x' }],
    });
  });

  it('modo real excluye demos y semillas', async () => {
    findMock.mockReturnValue(findChain([]));

    await getBookingsByDate('2026-11-28');

    expect(findMock).toHaveBeenCalledWith({
      date: '2026-11-28',
      demoSessionId: { $exists: false },
      isDemoSeed: { $ne: true },
    });
  });
});

describe('updateBookingStatus - aislamiento', () => {
  it('modo preview filtra por sesión y aplica estado/pago', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain({ _id: 'b1', status: 'cancelled' }));

    await updateBookingStatus('b1', 'cancelled', 'fully_paid', 'demo_x');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      { $set: { status: 'cancelled', paymentStatus: 'fully_paid' } },
      { new: true, runValidators: true }
    );
  });

  it('modo real usa filtro sin demos', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain({ _id: 'b1' }));

    await updateBookingStatus('b1', 'completed');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: { $exists: false }, isDemoSeed: { $ne: true } },
      { $set: { status: 'completed' } },
      { new: true, runValidators: true }
    );
  });

  it('lanza error si no encuentra o no tiene permisos', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain(null));

    await expect(updateBookingStatus('b1', 'confirmed')).rejects.toThrow(
      'No se encontró la reserva o no tenés permisos para modificarla.'
    );
  });
});

describe('cancelBooking - aislamiento', () => {
  it('modo preview filtra por sesión', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain({ _id: 'b1', status: 'cancelled' }));

    await cancelBooking('b1', 'demo_x');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      { $set: { status: 'cancelled' } },
      { new: true }
    );
  });

  it('lanza error si no encuentra o no tiene permisos', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain(null));

    await expect(cancelBooking('b1')).rejects.toThrow(
      'No se encontró la reserva o no tenés permisos para cancelarla.'
    );
  });
});

describe('reactivateBooking - aislamiento y conflictos', () => {
  it('lanza error si no encuentra la reserva', async () => {
    findOneMock.mockResolvedValue(null);

    await expect(reactivateBooking('b1', 'demo_x')).rejects.toThrow(
      'No se encontró la reserva o no tenés permisos para reactivarla.'
    );
    expect(findOneAndUpdateMock).not.toHaveBeenCalled();
  });

  it('lanza error ante conflicto de horario', async () => {
    findOneMock
      .mockResolvedValueOnce(bookingDoc)
      .mockResolvedValueOnce({ _id: 'other' });

    await expect(reactivateBooking('b1', 'demo_x')).rejects.toThrow(
      'Ese horario ya fue ocupado por otra reserva activa en este entorno.'
    );
    expect(findOneAndUpdateMock).not.toHaveBeenCalled();
  });

  it('reactiva respetando la sesión demo', async () => {
    findOneMock.mockResolvedValueOnce(bookingDoc).mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(
      updateChain({ ...bookingDoc, status: 'confirmed' })
    );

    await expect(reactivateBooking('b1', 'demo_x')).resolves.toMatchObject({
      status: 'confirmed',
    });

    expect(findOneMock).toHaveBeenNthCalledWith(1, {
      _id: 'b1',
      demoSessionId: 'demo_x',
    });
    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      { $set: { status: 'confirmed' } },
      { new: true }
    );
  });

  it('en modo real usa filtro sin demos', async () => {
    findOneMock.mockResolvedValueOnce(bookingDoc).mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(
      updateChain({ ...bookingDoc, status: 'confirmed' })
    );

    await reactivateBooking('b1');

    expect(findOneMock).toHaveBeenNthCalledWith(1, {
      _id: 'b1',
      demoSessionId: { $exists: false },
      isDemoSeed: { $ne: true },
    });
  });
});
