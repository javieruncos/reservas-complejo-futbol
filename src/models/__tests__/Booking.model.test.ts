import { describe, it, expect } from 'vitest';
import { Booking } from '@/models/Booking';

describe('Booking model - TTL e aislamiento demo', () => {
  it('define el índice TTL sobre expiresAt con expireAfterSeconds 0', () => {
    const indexes = Booking.schema.indexes();

    const ttl = indexes.find(([fields, options]) => {
      const f = fields as Record<string, unknown>;
      const o = options as Record<string, unknown>;
      return f.expiresAt === 1 && o.expireAfterSeconds === 0;
    });

    expect(ttl).toBeDefined();
  });

  it('no define un TTL sobre createdAt', () => {
    const indexes = Booking.schema.indexes();

    const wrong = indexes.find(([fields, options]) => {
      const f = fields as Record<string, unknown>;
      const o = options as Record<string, unknown>;
      return f.createdAt === 1 && typeof o.expireAfterSeconds === 'number';
    });

    expect(wrong).toBeUndefined();
  });

  it('define los campos isDemoSeed y expiresAt', () => {
    expect(Booking.schema.path('isDemoSeed')).toBeDefined();
    expect(Booking.schema.path('expiresAt')).toBeDefined();
  });

  it('isDemoSeed tiene default false', () => {
    const path = Booking.schema.path('isDemoSeed');
    expect(path?.options.default).toBe(false);
  });
});

describe('Booking model - ocupación y ámbitos', () => {
  it('define los campos occupiedSlots y bookingScope', () => {
    expect(Booking.schema.path('occupiedSlots')).toBeDefined();
    expect(Booking.schema.path('bookingScope')).toBeDefined();
  });

  it('occupiedSlots es un array de strings con default vacío', () => {
    const path = Booking.schema.path('occupiedSlots');
    expect(path).toBeDefined();
    expect((path as { instance?: string }).instance).toBe('Array');
    expect(path?.options.default).toEqual([]);
  });

  it('bookingScope es opcional y no tiene default', () => {
    const path = Booking.schema.path('bookingScope');
    expect(path).toBeDefined();
    expect(Boolean(path?.isRequired)).toBe(false);
    expect(path?.options.default).toBeUndefined();
  });

  it('una semilla puede existir sin bookingScope', () => {
    const doc = new Booking({
      court: '507f1f77bcf86cd799439011',
      date: '2026-01-01',
      startTime: '10:00',
      endTime: '11:00',
      clientName: 'Semilla',
      clientPhone: '1122334455',
      totalPrice: 1000,
      isDemoSeed: true,
    });

    expect(doc.bookingScope).toBeUndefined();
    expect(doc.occupiedSlots).toEqual([]);
  });

  it('define el índice único parcial de ocupación con sus claves y filtro', () => {
    const indexes = Booking.schema.indexes();

    const occupancy = indexes.find(([fields]) => {
      const f = fields as Record<string, unknown>;
      return (
        f.court === 1 &&
        f.date === 1 &&
        f.bookingScope === 1 &&
        f.occupiedSlots === 1
      );
    });

    expect(occupancy).toBeDefined();
    const [, options] = occupancy!;
    expect(options.unique).toBe(true);
    expect(options.partialFilterExpression).toEqual({
      bookingScope: { $exists: true, $type: 'string' },
      status: { $in: ['confirmed', 'completed'] },
    });
  });

  it('conserva el índice TTL y no lo confunde con el índice de ocupación', () => {
    const indexes = Booking.schema.indexes();

    const ttl = indexes.find(([fields]) => {
      const f = fields as Record<string, unknown>;
      return f.expiresAt === 1;
    });

    expect(ttl).toBeDefined();
    expect(ttl![1]).toMatchObject({ expireAfterSeconds: 0 });
  });
});
