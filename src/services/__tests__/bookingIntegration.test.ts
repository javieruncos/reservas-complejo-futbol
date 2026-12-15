import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import mongoose from 'mongoose';
import { Booking } from '@/models/Booking';
import { Court } from '@/models/Court';
import { createBooking, cancelBooking } from '@/services/bookingService';

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn().mockResolvedValue({ role: 'admin' }),
}));

describe('Booking - Pruebas de Integración con MongoDB Real (Unicidad y Concurrencia)', () => {
  beforeAll(async () => {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/reserva-canchas';
    const testUri = uri.replace(/\/[^/?]+(\?|$)/, '/reserva-canchas-test$1');
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(testUri);
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      const db = mongoose.connection.db;
      if (db) {
        await db.dropDatabase();
      }
      await mongoose.disconnect();
    }
  });

  beforeEach(async () => {
    await Booking.deleteMany({});
    await Court.deleteMany({});
    await Court.create([
      { _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'), name: 'Cancha 1', type: 'Fútbol 5', surface: 'Césped', isCovered: false, pricePerHour: 10000, allowedDurations: [60, 90, 120], isActive: true },
      { _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439012'), name: 'Cancha 2', type: 'Fútbol 5', surface: 'Césped', isCovered: false, pricePerHour: 10000, allowedDurations: [60, 90, 120], isActive: true },
    ]);
  });

  it('Caso A: Slots consecutivos se insertan correctamente', async () => {
    const b1 = await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'Cliente A',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    const b2 = await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '11:00',
      endTime: '12:00',
      durationMinutes: 60,
      clientName: 'Cliente B',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    expect(b1._id).toBeDefined();
    expect(b2._id).toBeDefined();
    const count = await Booking.countDocuments({ status: 'confirmed' });
    expect(count).toBe(2);
  });

  it('Caso B: Solapamiento parcial falla con error de ocupación', async () => {
    await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:30',
      durationMinutes: 90,
      clientName: 'Cliente A',
      clientPhone: '1122334455',
      totalPrice: 15000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    await expect(
      createBooking({
        courtId: '507f1f77bcf86cd799439011',
        date: '2026-12-01',
        startTime: '11:00',
        endTime: '12:00',
        durationMinutes: 60,
        clientName: 'Cliente B',
        clientPhone: '1122334455',
        totalPrice: 10000,
        status: 'confirmed',
        paymentStatus: 'pending',
        depositAmount: 0,
      })
    ).rejects.toThrow('Ya existe una reserva confirmada o activa en ese horario para esta cancha.');
  });

  it('Caso C: Canchas diferentes permiten el mismo slot', async () => {
    const b1 = await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'Cliente A',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    const b2 = await createBooking({
      courtId: '507f1f77bcf86cd799439012',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'Cliente B',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    expect(b1._id).toBeDefined();
    expect(b2._id).toBeDefined();
  });

  it('Caso D: Sesiones Preview diferentes permiten el mismo slot', async () => {
    const { getCurrentUser } = await import('@/lib/auth');
    vi.mocked(getCurrentUser).mockResolvedValueOnce({ userId: 'u1', email: 'a@a.com', role: 'preview', demoSessionId: 'session_A' });
    const b1 = await createBooking(
      {
        courtId: '507f1f77bcf86cd799439011',
        date: '2026-12-01',
        startTime: '10:00',
        endTime: '11:00',
        durationMinutes: 60,
        clientName: 'Preview A',
        clientPhone: '1122334455',
        totalPrice: 10000,
        status: 'confirmed',
        paymentStatus: 'pending',
        depositAmount: 0,
      }
    );

    vi.mocked(getCurrentUser).mockResolvedValueOnce({ userId: 'u2', email: 'b@b.com', role: 'preview', demoSessionId: 'session_B' });
    const b2 = await createBooking(
      {
        courtId: '507f1f77bcf86cd799439011',
        date: '2026-12-01',
        startTime: '10:00',
        endTime: '11:00',
        durationMinutes: 60,
        clientName: 'Preview B',
        clientPhone: '1122334455',
        totalPrice: 10000,
        status: 'confirmed',
        paymentStatus: 'pending',
        depositAmount: 0,
      }
    );

    expect(b1._id).toBeDefined();
    expect(b2._id).toBeDefined();
  });

  it('Caso E: Reservas semilla sin bookingScope no generan conflicto', async () => {
    await Booking.create([
      {
        court: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
        date: '2026-12-01',
        startTime: '10:00',
        endTime: '11:00',
        durationMinutes: 60,
        clientName: 'Seed 1',
        clientPhone: '1122334455',
        totalPrice: 10000,
        status: 'confirmed',
        isDemoSeed: true,
        occupiedSlots: ['10:00'],
      },
      {
        court: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
        date: '2026-12-01',
        startTime: '10:00',
        endTime: '11:00',
        durationMinutes: 60,
        clientName: 'Seed 2',
        clientPhone: '1122334455',
        totalPrice: 10000,
        status: 'confirmed',
        isDemoSeed: true,
        occupiedSlots: ['10:00'],
      },
    ]);

    const count = await Booking.countDocuments({ isDemoSeed: true });
    expect(count).toBe(2);
  });

  it('Caso F: Cancelación libera el slot para una nueva reserva', async () => {
    const b1 = await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'Cliente A',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    await cancelBooking(b1._id.toString());

    const b2 = await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'Cliente B',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    expect(b2._id).toBeDefined();
  });

  it('Caso G: Estados confirmed y completed participan en índice; cancelled no', async () => {
    await Booking.create({
      court: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'Cancelled One',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'cancelled',
      bookingScope: 'production',
      occupiedSlots: [],
    });

    const b = await createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '10:00',
      endTime: '11:00',
      durationMinutes: 60,
      clientName: 'New One',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    expect(b._id).toBeDefined();
  });

  it('Concurrencia: Inserciones simultáneas del mismo slot solo permiten una', async () => {
    const p1 = createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '15:00',
      endTime: '16:00',
      durationMinutes: 60,
      clientName: 'Concurrent 1',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    const p2 = createBooking({
      courtId: '507f1f77bcf86cd799439011',
      date: '2026-12-01',
      startTime: '15:00',
      endTime: '16:00',
      durationMinutes: 60,
      clientName: 'Concurrent 2',
      clientPhone: '1122334455',
      totalPrice: 10000,
      status: 'confirmed',
      paymentStatus: 'pending',
      depositAmount: 0,
    });

    const results = await Promise.allSettled([p1, p2]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const message = (rejected[0] as PromiseRejectedResult).reason.message as string;
    expect([
      'El horario seleccionado ya está ocupado. Actualizá la agenda e intentá nuevamente.',
      'Ya existe una reserva confirmada o activa en ese horario para esta cancha.',
    ]).toContain(message);

    const persisted = await Booking.countDocuments({
      date: '2026-12-01',
      status: { $in: ['confirmed', 'completed'] },
    });
    expect(persisted).toBe(1);
  });
});
