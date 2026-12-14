import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { BookingInput } from '@/schemas/booking.schema';

const { findMock, findOneMock, findOneAndUpdateMock, saveMock, bookingCtor, courtFindByIdMock, getCurrentUserMock } = vi.hoisted(
  () => ({
    findMock: vi.fn(),
    findOneMock: vi.fn(),
    findOneAndUpdateMock: vi.fn(),
    saveMock: vi.fn(),
    bookingCtor: vi.fn(),
    courtFindByIdMock: vi.fn(),
    getCurrentUserMock: vi.fn(),
  })
);

vi.mock('@/lib/auth', () => ({
  getCurrentUser: getCurrentUserMock,
}));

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

vi.mock('@/models/Court', () => ({
  Court: {
    findById: courtFindByIdMock,
  },
}));

import {
  getBookingsByDate,
  getBookingHistory,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  reactivateBooking,
  updateBooking,
} from '@/services/bookingService';

const bookingInput: BookingInput = {
  courtId: 'court_1',
  date: '2026-11-28',
  startTime: '10:00',
  endTime: '11:00',
  durationMinutes: 60,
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

const existingBookingDoc = {
  ...bookingDoc,
  durationMinutes: 60,
  status: 'confirmed' as const,
  paymentStatus: 'pending' as const,
  bookingScope: 'production',
};

const OCCUPANCY_CONFLICT_MESSAGE =
  'El horario seleccionado ya está ocupado. Actualizá la agenda e intentá nuevamente.';

function occupancyDuplicateError(keyPattern: Record<string, unknown> = {
  court: 1,
  date: 1,
  bookingScope: 1,
  occupiedSlots: 1,
}) {
  return Object.assign(
    new Error('E11000 duplicate key error collection: reserva-canchas.bookings'),
    { code: 11000, keyPattern }
  );
}

function createFindChain(result: unknown) {
  const lean = vi.fn().mockResolvedValue(result);
  const sort = vi.fn().mockReturnValue({ lean });
  const populate = vi.fn().mockReturnValue({ sort });
  return { chain: { populate, sort, lean }, populate, sort, lean };
}

function findChain(result: unknown) {
  return createFindChain(result).chain;
}

function updateChain(result: unknown) {
  return { populate: vi.fn().mockResolvedValue(result) };
}

beforeEach(() => {
  vi.resetAllMocks();
  getCurrentUserMock.mockResolvedValue({ role: 'admin' });
  courtFindByIdMock.mockResolvedValue({
    _id: 'court_1',
    isActive: true,
    pricePerHour: 1000,
    allowedDurations: [60, 90, 120],
  });
});

describe('createBooking - aislamiento demo/real', () => {
  it('en modo preview agrega demoSessionId y expiresAt a ~30 minutos', async () => {
    getCurrentUserMock.mockResolvedValue({ role: 'preview', demoSessionId: 'demo_x' });
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    const before = Date.now();
    await createBooking(bookingInput);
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
    getCurrentUserMock.mockResolvedValue({ role: 'preview', demoSessionId: 'demo_x' });
    findOneMock.mockResolvedValue({ _id: 'existing' });

    await expect(createBooking(bookingInput)).rejects.toThrow(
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

describe('getBookingHistory - consulta global y aislamiento', () => {
  it('modo preview incluye semillas y la propia sesión', async () => {
    findMock.mockReturnValue(findChain([]));

    await getBookingHistory('demo_x');

    expect(findMock).toHaveBeenCalledWith({
      $or: [{ isDemoSeed: true }, { demoSessionId: 'demo_x' }],
    });
  });

  it('modo preview no incluye un filtro global que abarque otras sesiones', async () => {
    findMock.mockReturnValue(findChain([]));

    await getBookingHistory('demo_x');

    const filter = findMock.mock.calls[0][0] as Record<string, unknown>;
    expect(filter).not.toHaveProperty('demoSessionId');
    expect(filter.$or).toEqual([{ isDemoSeed: true }, { demoSessionId: 'demo_x' }]);
  });

  it('modo real excluye demos y semillas', async () => {
    findMock.mockReturnValue(findChain([]));

    await getBookingHistory();

    expect(findMock).toHaveBeenCalledWith({
      demoSessionId: { $exists: false },
      isDemoSeed: { $ne: true },
    });
  });

  it('popula la cancha con los campos exactos', async () => {
    const { chain, populate } = createFindChain([]);
    findMock.mockReturnValue(chain);

    await getBookingHistory();

    expect(populate).toHaveBeenCalledWith('court', 'name type pricePerHour');
  });

  it('ordena por fecha y horario descendente', async () => {
    const { chain, sort } = createFindChain([]);
    findMock.mockReturnValue(chain);

    await getBookingHistory();

    expect(sort).toHaveBeenCalledWith({ date: -1, startTime: -1 });
  });

  it('devuelve todos los estados sin filtrar por estado', async () => {
    const history = [
      { _id: 'b1', status: 'confirmed' },
      { _id: 'b2', status: 'completed' },
      { _id: 'b3', status: 'cancelled' },
    ];
    const { chain } = createFindChain(history);
    findMock.mockReturnValue(chain);

    await expect(getBookingHistory()).resolves.toEqual(history);

    const filter = findMock.mock.calls[0][0] as Record<string, unknown>;
    expect(filter).not.toHaveProperty('status');
  });

  it('devuelve una colección vacía cuando no hay reservas', async () => {
    const { chain } = createFindChain([]);
    findMock.mockReturnValue(chain);

    await expect(getBookingHistory()).resolves.toEqual([]);
  });
});

describe('updateBookingStatus - aislamiento', () => {
  it('modo preview filtra por sesión y aplica estado/pago', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain({ _id: 'b1', status: 'cancelled' }));

    await updateBookingStatus('b1', 'cancelled', 'fully_paid', 'demo_x');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      {
        $set: {
          status: 'cancelled',
          paymentStatus: 'fully_paid',
          occupiedSlots: [],
        },
      },
      { new: true, runValidators: true }
    );
  });

  it('modo real usa filtro sin demos y conserva la ocupación al completar', async () => {
    findOneMock.mockResolvedValueOnce(existingBookingDoc);
    findOneAndUpdateMock.mockReturnValue(updateChain({ _id: 'b1' }));

    await updateBookingStatus('b1', 'completed');

    expect(findOneMock).toHaveBeenCalledWith({
      _id: 'b1',
      demoSessionId: { $exists: false },
      isDemoSeed: { $ne: true },
    });
    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: { $exists: false }, isDemoSeed: { $ne: true } },
      {
        $set: {
          status: 'completed',
          occupiedSlots: ['10:00'],
          bookingScope: 'production',
        },
      },
      { new: true, runValidators: true }
    );
  });

  it('lanza error si no encuentra o no tiene permisos', async () => {
    findOneMock.mockResolvedValueOnce(existingBookingDoc);
    findOneAndUpdateMock.mockReturnValue(updateChain(null));

    await expect(updateBookingStatus('b1', 'confirmed')).rejects.toThrow(
      'No se encontró la reserva o no tenés permisos para modificarla.'
    );
  });

  it('al reactivar vía cambio de estado recalcula la ocupación', async () => {
    findOneMock
      .mockResolvedValueOnce({
        ...existingBookingDoc,
        status: 'cancelled',
        bookingScope: undefined,
      })
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(
      updateChain({ ...existingBookingDoc, status: 'confirmed' })
    );

    await updateBookingStatus('b1', 'confirmed', undefined, 'demo_x');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      {
        $set: {
          status: 'confirmed',
          occupiedSlots: ['10:00'],
          bookingScope: 'demo:demo_x',
        },
      },
      { new: true, runValidators: true }
    );
  });

  it('no reactiva por cambio de estado si el horario ya está ocupado', async () => {
    findOneMock
      .mockResolvedValueOnce({ ...existingBookingDoc, status: 'cancelled' })
      .mockResolvedValueOnce({ _id: 'other' });

    await expect(updateBookingStatus('b1', 'confirmed')).rejects.toThrow(
      'Ese horario ya fue ocupado por otra reserva activa en este entorno.'
    );
    expect(findOneAndUpdateMock).not.toHaveBeenCalled();
  });
});

describe('cancelBooking - aislamiento', () => {
  it('modo preview filtra por sesión', async () => {
    findOneAndUpdateMock.mockReturnValue(updateChain({ _id: 'b1', status: 'cancelled' }));

    await cancelBooking('b1', 'demo_x');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      { $set: { status: 'cancelled', occupiedSlots: [] } },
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
      {
        $set: {
          status: 'confirmed',
          occupiedSlots: ['10:00'],
          bookingScope: 'demo:demo_x',
        },
      },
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

describe('createBooking - duraciones variables y reglas de backend', () => {
  it('permite reservas de 90 y 120 minutos si la cancha las permite y calcula el precio correctamente', async () => {
    courtFindByIdMock.mockResolvedValue({
      _id: 'court_1',
      isActive: true,
      pricePerHour: 10000,
      allowedDurations: [60, 90, 120],
    });
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b_var' });

    await createBooking({
      ...bookingInput,
      durationMinutes: 90,
    });

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.durationMinutes).toBe(90);
    expect(arg.endTime).toBe('11:30');
    expect(arg.totalPrice).toBe(15000); // 10000 * (90/60)
  });

  it('rechaza duraciones no permitidas por la cancha', async () => {
    courtFindByIdMock.mockResolvedValue({
      _id: 'court_1',
      isActive: true,
      pricePerHour: 10000,
      allowedDurations: [60],
    });

    await expect(
      createBooking({
        ...bookingInput,
        durationMinutes: 120,
      })
    ).rejects.toThrow('Esta cancha no permite reservas de 120 minutos.');
  });

  it('rechaza horarios de inicio que no sean en punto', async () => {
    courtFindByIdMock.mockResolvedValue({
      _id: 'court_1',
      isActive: true,
      pricePerHour: 10000,
      allowedDurations: [60, 90],
    });

    await expect(
      createBooking({
        ...bookingInput,
        startTime: '10:30',
        durationMinutes: 60,
      })
    ).rejects.toThrow('El horario de inicio debe ser una hora exacta (HH:00).');
  });

  it('rechaza reservas que superen el cierre (24:00)', async () => {
    courtFindByIdMock.mockResolvedValue({
      _id: 'court_1',
      isActive: true,
      pricePerHour: 10000,
      allowedDurations: [60, 90, 120],
    });

    await expect(
      createBooking({
        ...bookingInput,
        startTime: '23:00',
        durationMinutes: 120,
      })
    ).rejects.toThrow('La reserva supera el horario de cierre del complejo.');
  });
});

describe('createBooking - ocupación y ámbito', () => {
  it('asigna bookingScope "production" en producción', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    await createBooking(bookingInput);

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.bookingScope).toBe('production');
  });

  it('asigna bookingScope "demo:<demoSessionId>" en Preview', async () => {
    getCurrentUserMock.mockResolvedValue({ role: 'preview', demoSessionId: 'demo_abc' });
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    await createBooking(bookingInput);

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.bookingScope).toBe('demo:demo_abc');
  });

  it('dos sesiones Preview distintas reciben ámbitos distintos', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    getCurrentUserMock.mockResolvedValueOnce({ role: 'preview', demoSessionId: 'demo_a' });
    await createBooking(bookingInput);
    getCurrentUserMock.mockResolvedValueOnce({ role: 'preview', demoSessionId: 'demo_b' });
    await createBooking(bookingInput);

    const scopes = bookingCtor.mock.calls.map(
      ([data]) => (data as Record<string, unknown>).bookingScope
    );
    expect(scopes).toEqual(['demo:demo_a', 'demo:demo_b']);
  });

  it('no asigna ámbitos de semilla y excluye semillas de las escrituras', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    await createBooking(bookingInput);

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.bookingScope).toBe('production');
    expect(arg.bookingScope).not.toBe('seed');
    expect(findOneMock).toHaveBeenCalledWith(
      expect.objectContaining({
        demoSessionId: { $exists: false },
        isDemoSeed: { $ne: true },
      })
    );
  });

  it('una reserva de 10:00 a 11:00 ocupa solo ["10:00"]', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    await createBooking(bookingInput);

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.occupiedSlots).toEqual(['10:00']);
  });

  it('una reserva de 10:00 a 11:30 ocupa ["10:00", "11:00"]', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    await createBooking({ ...bookingInput, durationMinutes: 90 });

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.occupiedSlots).toEqual(['10:00', '11:00']);
  });

  it('ignora bookingScope y occupiedSlots enviados por el cliente', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b1' });

    const tampered = {
      ...bookingInput,
      bookingScope: 'hacked',
      occupiedSlots: ['99:00'],
    } as BookingInput;

    await createBooking(tampered);

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.bookingScope).toBe('production');
    expect(arg.occupiedSlots).toEqual(['10:00']);
  });
});

describe('createBooking - errores de unicidad', () => {
  it('traduce E11000 del índice de ocupación a un error controlado', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockRejectedValue(occupancyDuplicateError());

    await expect(createBooking(bookingInput)).rejects.toThrow(
      OCCUPANCY_CONFLICT_MESSAGE
    );
  });

  it('propaga otros E11000 que no son del índice de ocupación', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockRejectedValue(occupancyDuplicateError({ email: 1 }));

    await expect(createBooking(bookingInput)).rejects.toThrow(
      'E11000 duplicate key error collection: reserva-canchas.bookings'
    );
  });

  it('propaga errores de MongoDB ajenos al índice de ocupación', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockRejectedValue(
      Object.assign(new Error('connection reset'), { code: 11600 })
    );

    await expect(createBooking(bookingInput)).rejects.toThrow('connection reset');
  });
});

describe('updateBooking - ocupación y ámbito', () => {
  it('recalcula endTime, occupiedSlots y conserva el ámbito', async () => {
    findOneMock
      .mockResolvedValueOnce(existingBookingDoc)
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(
      updateChain({ ...existingBookingDoc, durationMinutes: 90 })
    );

    await updateBooking('b1', { ...bookingInput, durationMinutes: 90 });

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: { $exists: false }, isDemoSeed: { $ne: true } },
      {
        $set: expect.objectContaining({
          endTime: '11:30',
          durationMinutes: 90,
          occupiedSlots: ['10:00', '11:00'],
          bookingScope: 'production',
        }),
      },
      { new: true, runValidators: true }
    );
  });

  it('determina el ámbito cuando la reserva no lo tiene', async () => {
    getCurrentUserMock.mockResolvedValue({ role: 'preview', demoSessionId: 'demo_z' });
    findOneMock
      .mockResolvedValueOnce({ ...existingBookingDoc, bookingScope: undefined })
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(updateChain({ ...existingBookingDoc }));

    await updateBooking('b1', bookingInput);

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_z' },
      {
        $set: expect.objectContaining({
          bookingScope: 'demo:demo_z',
          occupiedSlots: ['10:00'],
        }),
      },
      { new: true, runValidators: true }
    );
  });

  it('actualizar con customerId null aplica $unset para desvincular', async () => {
    getCurrentUserMock.mockResolvedValue({ role: 'admin' });
    findOneMock
      .mockResolvedValueOnce(existingBookingDoc)
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(updateChain({ ...existingBookingDoc }));

    await updateBooking('b1', { ...bookingInput, customerId: null });

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: { $exists: false }, isDemoSeed: { $ne: true } },
      expect.objectContaining({
        $unset: { customerId: '' },
      }),
      { new: true, runValidators: true }
    );
  });

  it('traduce E11000 del índice de ocupación al actualizar', async () => {
    findOneMock
      .mockResolvedValueOnce(existingBookingDoc)
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue({
      populate: vi.fn().mockRejectedValue(occupancyDuplicateError()),
    });

    await expect(updateBooking('b1', bookingInput)).rejects.toThrow(
      OCCUPANCY_CONFLICT_MESSAGE
    );
  });
});

describe('reactivateBooking - ocupación y errores', () => {
  it('restaura la ocupación y preserva el ámbito original', async () => {
    findOneMock
      .mockResolvedValueOnce({
        ...existingBookingDoc,
        status: 'cancelled',
        bookingScope: 'demo:orig',
      })
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue(
      updateChain({ ...existingBookingDoc, status: 'confirmed' })
    );

    await reactivateBooking('b1', 'demo_x');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: 'demo_x' },
      {
        $set: {
          status: 'confirmed',
          occupiedSlots: ['10:00'],
          bookingScope: 'demo:orig',
        },
      },
      { new: true }
    );
  });

  it('traduce E11000 del índice de ocupación al reactivar', async () => {
    findOneMock
      .mockResolvedValueOnce({ ...existingBookingDoc, status: 'cancelled' })
      .mockResolvedValueOnce(null);
    findOneAndUpdateMock.mockReturnValue({
      populate: vi.fn().mockRejectedValue(occupancyDuplicateError()),
    });

    await expect(reactivateBooking('b1')).rejects.toThrow(
      OCCUPANCY_CONFLICT_MESSAGE
    );
  });
});

describe('cancelBooking - ocupación', () => {
  it('al cancelar vacía occupiedSlots para liberar el horario', async () => {
    findOneAndUpdateMock.mockReturnValue(
      updateChain({ _id: 'b1', status: 'cancelled', occupiedSlots: [] })
    );

    await cancelBooking('b1');

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: 'b1', demoSessionId: { $exists: false }, isDemoSeed: { $ne: true } },
      { $set: { status: 'cancelled', occupiedSlots: [] } },
      { new: true }
    );
  });
});

describe('createBooking - intervalos adyacentes', () => {
  it('una reserva de 11:00 a 12:00 no choca con una de 10:00 a 11:00', async () => {
    findOneMock.mockResolvedValue(null);
    saveMock.mockResolvedValue({ _id: 'b2' });

    await createBooking({ ...bookingInput, startTime: '11:00', endTime: '12:00' });

    const arg = bookingCtor.mock.calls[0][0] as Record<string, unknown>;
    expect(arg.occupiedSlots).toEqual(['11:00']);
    expect(saveMock).toHaveBeenCalled();
  });
});
