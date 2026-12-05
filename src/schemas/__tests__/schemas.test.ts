import { describe, it, expect } from 'vitest';
import { bookingSchema } from '@/schemas/booking.schema';
import { courtSchema } from '@/schemas/court.schema';
import { userSchema } from '@/schemas/user.schema';
import { loginSchema } from '@/schemas/login.schema';

const validBooking = {
  courtId: 'court_1',
  date: '2026-11-28',
  startTime: '10:00',
  endTime: '11:00',
  clientName: 'Juan Pérez',
  clientPhone: '1122334455',
  totalPrice: 1000,
};

const validCourt = {
  name: 'Cancha 1',
  type: 'Fútbol 5',
  surface: 'Césped sintético',
  isCovered: false,
  pricePerHour: 15000,
  isActive: true,
};

const validUser = {
  name: 'Ana',
  email: 'ana@test.com',
  password: 'secret123',
  role: 'staff',
  isActive: true,
};

describe('bookingSchema', () => {
  it('acepta una reserva válida y aplica los valores por defecto', () => {
    const result = bookingSchema.safeParse(validBooking);
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Se esperaba una reserva válida');
    expect(result.data.status).toBe('confirmed');
    expect(result.data.paymentStatus).toBe('pending');
    expect(result.data.depositAmount).toBe(0);
  });

  it('rechaza un formato de fecha inválido', () => {
    const result = bookingSchema.safeParse({ ...validBooking, date: '28/11/2026' });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de fecha');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['date'] })])
    );
  });

  it('rechaza un formato de hora inválido', () => {
    const result = bookingSchema.safeParse({ ...validBooking, startTime: '25:00' });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de hora');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['startTime'] })])
    );
  });

  it('rechaza una seña mayor al precio total', () => {
    const result = bookingSchema.safeParse({
      ...validBooking,
      totalPrice: 100,
      depositAmount: 200,
    });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de seña');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ['depositAmount'],
          message: 'La seña no puede ser mayor que el precio total',
        }),
      ])
    );
  });

  it('rechaza una seña negativa', () => {
    const result = bookingSchema.safeParse({ ...validBooking, depositAmount: -1 });
    expect(result.success).toBe(false);
  });

  it('rechaza notas de más de 200 caracteres', () => {
    const result = bookingSchema.safeParse({ ...validBooking, notes: 'a'.repeat(201) });
    expect(result.success).toBe(false);
  });
});

describe('courtSchema', () => {
  it('acepta una cancha válida y aplica los valores por defecto', () => {
    const result = courtSchema.safeParse({
      name: 'Cancha 2',
      type: 'Fútbol 7',
      surface: 'Césped',
      pricePerHour: 20000,
    });
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Se esperaba una cancha válida');
    expect(result.data.isCovered).toBe(false);
    expect(result.data.isActive).toBe(true);
  });

  it('rechaza un tipo de cancha inválido', () => {
    const result = courtSchema.safeParse({ ...validCourt, type: 'Fútbol 11' });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de tipo');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['type'] })])
    );
  });

  it('rechaza un precio por hora no positivo', () => {
    const result = courtSchema.safeParse({ ...validCourt, pricePerHour: 0 });
    expect(result.success).toBe(false);
  });
});

describe('userSchema', () => {
  it('acepta un usuario válido', () => {
    const result = userSchema.safeParse(validUser);
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Se esperaba un usuario válido');
    expect(result.data.role).toBe('staff');
    expect(result.data.isActive).toBe(true);
  });

  it('aplica el rol preview y isActive por defecto', () => {
    const result = userSchema.safeParse({
      name: 'Nuevo',
      email: 'nuevo@test.com',
      password: 'secret123',
    });
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Se esperaba un usuario válido');
    expect(result.data.role).toBe('preview');
    expect(result.data.isActive).toBe(true);
  });

  it('rechaza un correo inválido', () => {
    const result = userSchema.safeParse({ ...validUser, email: 'no-es-email' });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de email');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['email'] })])
    );
  });

  it('rechaza una contraseña de menos de 6 caracteres', () => {
    const result = userSchema.safeParse({ ...validUser, password: '123' });
    expect(result.success).toBe(false);
  });

  it('rechaza un rol inválido', () => {
    const result = userSchema.safeParse({ ...validUser, role: 'superadmin' });
    expect(result.success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('acepta un correo válido y una contraseña no vacía', () => {
    const result = loginSchema.safeParse({
      email: 'staff@test.com',
      password: 'secret',
    });
    expect(result.success).toBe(true);
  });

  it('recorta espacios del correo antes de validarlo', () => {
    const result = loginSchema.safeParse({
      email: '  staff@test.com  ',
      password: 'secret',
    });
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('Se esperaba un inicio de sesión válido');
    expect(result.data.email).toBe('staff@test.com');
  });

  it('rechaza un correo inválido', () => {
    const result = loginSchema.safeParse({
      email: 'correo-inválido',
      password: 'secret',
    });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de email');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['email'] })])
    );
  });

  it('rechaza una contraseña vacía', () => {
    const result = loginSchema.safeParse({
      email: 'staff@test.com',
      password: '',
    });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Se esperaba un error de contraseña');
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['password'] })])
    );
  });
});
