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
