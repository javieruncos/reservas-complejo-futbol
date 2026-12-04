import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  getCurrentUserMock,
  signTokenMock,
  getBookingsByDateMock,
  createBookingMock,
  cancelBookingMock,
  updateBookingStatusMock,
  reactivateBookingMock,
  createCourtMock,
  getActiveCourtsMock,
  updateCourtMock,
  desactivateCourtMock,
  getUsersMock,
  createUserMock,
  desactivateUserMock,
  revalidatePathMock,
  redirectMock,
  cookiesMock,
  cookieStore,
  findOneMock,
  compareMock,
} = vi.hoisted(() => {
  const store = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
  return {
    getCurrentUserMock: vi.fn(),
    signTokenMock: vi.fn(),
    getBookingsByDateMock: vi.fn(),
    createBookingMock: vi.fn(),
    cancelBookingMock: vi.fn(),
    updateBookingStatusMock: vi.fn(),
    reactivateBookingMock: vi.fn(),
    createCourtMock: vi.fn(),
    getActiveCourtsMock: vi.fn(),
    updateCourtMock: vi.fn(),
    desactivateCourtMock: vi.fn(),
    getUsersMock: vi.fn(),
    createUserMock: vi.fn(),
    desactivateUserMock: vi.fn(),
    revalidatePathMock: vi.fn(),
    redirectMock: vi.fn(),
    cookiesMock: vi.fn(),
    cookieStore: store,
    findOneMock: vi.fn(),
    compareMock: vi.fn(),
  };
});

vi.mock('@/lib/auth', () => ({
  getCurrentUser: getCurrentUserMock,
  signToken: signTokenMock,
  verifyToken: vi.fn(),
}));

vi.mock('@/services/bookingService', () => ({
  getBookingsByDate: getBookingsByDateMock,
  createBooking: createBookingMock,
  cancelBooking: cancelBookingMock,
  updateBookingStatus: updateBookingStatusMock,
  reactivateBooking: reactivateBookingMock,
}));

vi.mock('@/services/courtService', () => ({
  createCourt: createCourtMock,
  getActiveCourts: getActiveCourtsMock,
  updateCourt: updateCourtMock,
  desactivateCourt: desactivateCourtMock,
}));

vi.mock('@/services/userService', () => ({
  getUsers: getUsersMock,
  createUser: createUserMock,
  desactivateUser: desactivateUserMock,
}));

vi.mock('next/cache', () => ({ revalidatePath: revalidatePathMock }));
vi.mock('next/navigation', () => ({ redirect: redirectMock }));
vi.mock('next/headers', () => ({ cookies: cookiesMock }));
vi.mock('@/models/User', () => ({ User: { findOne: findOneMock } }));
vi.mock('bcryptjs', () => ({ default: { compare: compareMock, hash: vi.fn() } }));

import {
  getBookingsByDateAction,
  createBookingAction,
  cancelBookingAction,
  updateBookingStatusAction,
  reactivateBookingAction,
} from '@/actions/bookingActions';
import {
  createCourtAction,
  updateCourtAction,
  deactivateCourtAction,
} from '@/actions/courtActions';
import {
  getUsersAction,
  createUserAction,
  deactivateUserAction,
} from '@/actions/userActions';
import { loginAction, logoutAction } from '@/actions/authActions';
import connectDB from '@/lib/db';
import type { JWTPayload } from '@/lib/auth';
import type { BookingInput } from '@/schemas/booking.schema';
import type { CourtInput } from '@/schemas/court.schema';
import type { UserInput } from '@/schemas/user.schema';

const adminUser: JWTPayload = {
  userId: 'admin_1',
  email: 'admin@test.com',
  role: 'admin',
};

const staffUser: JWTPayload = {
  userId: 'staff_1',
  email: 'staff@test.com',
  role: 'staff',
};

const previewUser: JWTPayload = {
  userId: 'preview_1',
  email: 'preview@test.com',
  role: 'preview',
  demoSessionId: 'demo_x',
};

const validBookingInput: BookingInput = {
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

const validCourtInput: CourtInput = {
  name: 'Cancha 1',
  type: 'Fútbol 5',
  surface: 'Césped',
  isCovered: false,
  pricePerHour: 15000,
  isActive: true,
};

const validUserInput: UserInput = {
  name: 'Ana',
  email: 'ana@test.com',
  password: 'secret123',
  role: 'staff',
  isActive: true,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('bookingActions', () => {
  const withoutAuth: Array<[string, () => Promise<unknown>]> = [
    ['getBookingsByDateAction', () => getBookingsByDateAction('2026-11-28')],
    ['createBookingAction', () => createBookingAction(validBookingInput)],
    ['cancelBookingAction', () => cancelBookingAction('b1')],
    ['updateBookingStatusAction', () => updateBookingStatusAction('b1', 'confirmed')],
    ['reactivateBookingAction', () => reactivateBookingAction('b1')],
  ];

  it.each(withoutAuth)('%s rechaza sin sesión', async (_name, run) => {
    getCurrentUserMock.mockResolvedValue(null);

    await expect(run()).resolves.toEqual({ success: false, error: 'No autorizado' });

    expect(getBookingsByDateMock).not.toHaveBeenCalled();
    expect(createBookingMock).not.toHaveBeenCalled();
    expect(cancelBookingMock).not.toHaveBeenCalled();
    expect(updateBookingStatusMock).not.toHaveBeenCalled();
    expect(reactivateBookingMock).not.toHaveBeenCalled();
  });

  it('getBookingsByDateAction inyecta demoSessionId en preview', async () => {
    getCurrentUserMock.mockResolvedValue(previewUser);
    getBookingsByDateMock.mockResolvedValue([]);

    await getBookingsByDateAction('2026-11-28');

    expect(getBookingsByDateMock).toHaveBeenCalledWith('2026-11-28', 'demo_x');
  });

  it('createBookingAction inyecta demoSessionId en preview y revalida', async () => {
    getCurrentUserMock.mockResolvedValue(previewUser);
    createBookingMock.mockResolvedValue({ _id: 'b1' });

    const result = await createBookingAction(validBookingInput);

    expect(createBookingMock).toHaveBeenCalledWith(
      expect.objectContaining({ date: '2026-11-28' }),
      'demo_x'
    );
    expect(revalidatePathMock).toHaveBeenCalledWith('/admin/agenda');
    expect(result).toEqual({ success: true, data: { _id: 'b1' } });
  });

  it('cancelBookingAction inyecta demoSessionId en preview', async () => {
    getCurrentUserMock.mockResolvedValue(previewUser);
    cancelBookingMock.mockResolvedValue({ _id: 'b1', status: 'cancelled' });

    await cancelBookingAction('b1');

    expect(cancelBookingMock).toHaveBeenCalledWith('b1', 'demo_x');
  });

  it('updateBookingStatusAction inyecta demoSessionId y estado/pago', async () => {
    getCurrentUserMock.mockResolvedValue(previewUser);
    updateBookingStatusMock.mockResolvedValue({ _id: 'b1' });

    await updateBookingStatusAction('b1', 'cancelled', 'fully_paid');

    expect(updateBookingStatusMock).toHaveBeenCalledWith(
      'b1',
      'cancelled',
      'fully_paid',
      'demo_x'
    );
  });

  it('reactivateBookingAction inyecta demoSessionId en preview', async () => {
    getCurrentUserMock.mockResolvedValue(previewUser);
    reactivateBookingMock.mockResolvedValue({ _id: 'b1', status: 'confirmed' });

    await reactivateBookingAction('b1');

    expect(reactivateBookingMock).toHaveBeenCalledWith('b1', 'demo_x');
  });

  it('createBookingAction pasa undefined para admin', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    createBookingMock.mockResolvedValue({ _id: 'b1' });

    await createBookingAction(validBookingInput);

    expect(createBookingMock).toHaveBeenCalledWith(expect.any(Object), undefined);
  });

  it('updateBookingStatusAction pasa undefined para staff', async () => {
    getCurrentUserMock.mockResolvedValue(staffUser);
    updateBookingStatusMock.mockResolvedValue({ _id: 'b1' });

    await updateBookingStatusAction('b1', 'completed');

    expect(updateBookingStatusMock).toHaveBeenCalledWith(
      'b1',
      'completed',
      undefined,
      undefined
    );
  });

  it('createBookingAction devuelve errores de Zod formateados', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);

    const result = await createBookingAction({
      ...validBookingInput,
      date: '28/11/2026',
    });

    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de validación');
    expect(result.error).toEqual(expect.objectContaining({ date: expect.any(Array) }));
    expect(createBookingMock).not.toHaveBeenCalled();
  });

  it('createBookingAction captura excepciones de negocio', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    createBookingMock.mockRejectedValue(new Error('boom'));

    await expect(createBookingAction(validBookingInput)).resolves.toEqual({
      success: false,
      error: 'boom',
    });
  });
});

describe('courtActions', () => {
  const withoutAuth: Array<[string, () => Promise<unknown>]> = [
    ['createCourtAction', () => createCourtAction(validCourtInput)],
    ['updateCourtAction', () => updateCourtAction('c1', validCourtInput)],
    ['deactivateCourtAction', () => deactivateCourtAction('c1')],
  ];

  it.each(withoutAuth)('%s rechaza sin sesión', async (_name, run) => {
    getCurrentUserMock.mockResolvedValue(null);

    await expect(run()).resolves.toEqual({ success: false, error: 'No autorizado' });

    expect(createCourtMock).not.toHaveBeenCalled();
    expect(updateCourtMock).not.toHaveBeenCalled();
    expect(desactivateCourtMock).not.toHaveBeenCalled();
  });

  it('createCourtAction pasa el rol admin y revalida', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    createCourtMock.mockResolvedValue({ _id: 'c1' });

    await createCourtAction(validCourtInput);

    expect(createCourtMock).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Cancha 1' }),
      'admin'
    );
    expect(revalidatePathMock).toHaveBeenCalledWith('/admin/courts');
  });

  it('updateCourtAction pasa id y rol', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    updateCourtMock.mockResolvedValue({ _id: 'c1' });

    await updateCourtAction('c1', validCourtInput);

    expect(updateCourtMock).toHaveBeenCalledWith(expect.any(Object), 'c1', 'admin');
  });

  it('deactivateCourtAction pasa id y rol', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    desactivateCourtMock.mockResolvedValue({ _id: 'c1', isActive: false });

    await deactivateCourtAction('c1');

    expect(desactivateCourtMock).toHaveBeenCalledWith('c1', 'admin');
  });

  it('createCourtAction devuelve errores de Zod formateados', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);

    const result = await createCourtAction({ ...validCourtInput, pricePerHour: -5 });

    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de validación');
    expect(result.error).toEqual(
      expect.objectContaining({ pricePerHour: expect.any(Array) })
    );
  });

  it('createCourtAction captura excepciones de negocio', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    createCourtMock.mockRejectedValue(new Error('no se pudo'));

    await expect(createCourtAction(validCourtInput)).resolves.toEqual({
      success: false,
      error: 'no se pudo',
    });
  });
});

describe('userActions', () => {
  it('getUsersAction rechaza sin sesión', async () => {
    getCurrentUserMock.mockResolvedValue(null);

    await expect(getUsersAction()).resolves.toEqual({
      success: false,
      error: 'No autorizado. Iniciá sesión nuevamente.',
    });
    expect(getUsersMock).not.toHaveBeenCalled();
  });

  it('getUsersAction pasa el rol del usuario', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    getUsersMock.mockResolvedValue([]);

    await expect(getUsersAction()).resolves.toEqual({ success: true, data: [] });
    expect(getUsersMock).toHaveBeenCalledWith('admin');
  });

  it('createUserAction rechaza sin sesión', async () => {
    getCurrentUserMock.mockResolvedValue(null);

    await expect(createUserAction(validUserInput)).resolves.toEqual({
      success: false,
      error: 'No autorizado. Iniciá sesión nuevamente.',
    });
  });

  it('createUserAction pasa el rol y revalida', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    createUserMock.mockResolvedValue({ _id: 'u2' });

    await createUserAction(validUserInput);

    expect(createUserMock).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@test.com' }),
      'admin'
    );
    expect(revalidatePathMock).toHaveBeenCalledWith('/admin/users');
  });

  it('createUserAction devuelve errores de Zod formateados', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);

    const result = await createUserAction({ ...validUserInput, password: '123' });

    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de validación');
    expect(result.error).toEqual(
      expect.objectContaining({ password: expect.any(Array) })
    );
  });

  it('deactivateUserAction pasa id, rol y userId', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    desactivateUserMock.mockResolvedValue({ _id: 'u2', isActive: false });

    await deactivateUserAction('u2');

    expect(desactivateUserMock).toHaveBeenCalledWith('u2', 'admin', 'admin_1');
  });

  it('deactivateUserAction captura excepciones de negocio', async () => {
    getCurrentUserMock.mockResolvedValue(adminUser);
    desactivateUserMock.mockRejectedValue(
      new Error('No podés desactivar tu propia cuenta de administrador.')
    );

    await expect(deactivateUserAction('admin_1')).resolves.toEqual({
      success: false,
      error: 'No podés desactivar tu propia cuenta de administrador.',
    });
  });
});

describe('authActions', () => {
  beforeEach(() => {
    cookiesMock.mockResolvedValue(cookieStore);
  });

  it('login preview firma 30m, setea cookie httpOnly de 1800s y no conecta DB', async () => {
    signTokenMock.mockReturnValue('token-preview');

    const result = await loginAction({ isPreview: true });

    expect(connectDB).not.toHaveBeenCalled();
    expect(signTokenMock).toHaveBeenCalledWith(
      expect.objectContaining({
        role: 'preview',
        demoSessionId: expect.stringMatching(/^demo_/),
      }),
      '30m'
    );
    expect(cookieStore.set).toHaveBeenCalledWith(
      'auth_token',
      'token-preview',
      expect.objectContaining({ httpOnly: true, maxAge: 1800, sameSite: 'lax', path: '/' })
    );
    expect(result).toEqual({ success: true, role: 'preview' });
  });

  it('login real valida credenciales y setea cookie de 8h', async () => {
    findOneMock.mockResolvedValue({
      _id: { toString: () => 'uid' },
      email: 'admin@test.com',
      role: 'admin',
      password: 'hash',
    });
    compareMock.mockResolvedValue(true);
    signTokenMock.mockReturnValue('token-admin');

    const result = await loginAction({ email: 'ADMIN@test.com', password: 'pw' });

    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(findOneMock).toHaveBeenCalledWith({
      email: 'admin@test.com',
      isActive: true,
    });
    expect(compareMock).toHaveBeenCalledWith('pw', 'hash');
    expect(signTokenMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'uid', email: 'admin@test.com', role: 'admin' }),
      '8h'
    );
    expect(cookieStore.set).toHaveBeenCalledWith(
      'auth_token',
      'token-admin',
      expect.objectContaining({ httpOnly: true, maxAge: 28800 })
    );
    expect(result).toEqual({ success: true, role: 'admin' });
  });

  it('login real rechaza una contraseña inválida', async () => {
    findOneMock.mockResolvedValue({
      _id: { toString: () => 'uid' },
      email: 'admin@test.com',
      role: 'admin',
      password: 'hash',
    });
    compareMock.mockResolvedValue(false);

    await expect(loginAction({ email: 'admin@test.com', password: 'bad' })).resolves.toEqual({
      success: false,
      error: 'Credenciales inválidas.',
    });
    expect(signTokenMock).not.toHaveBeenCalled();
  });

  it('login real exige email y password', async () => {
    await expect(loginAction({ email: 'admin@test.com' })).resolves.toEqual({
      success: false,
      error: 'Completá todos los campos.',
    });
    expect(connectDB).toHaveBeenCalled();
  });

  it('logout elimina la cookie y redirige', async () => {
    await logoutAction();

    expect(cookieStore.delete).toHaveBeenCalledWith('auth_token');
    expect(redirectMock).toHaveBeenCalledWith('/login');
  });
});
