import { vi } from 'vitest';

process.env.JWT_SECRET = 'test_secret_key_2026';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/reserva-canchas-test';

// Evitamos cualquier conexión real a MongoDB durante los tests unitarios.
vi.mock('@/lib/db', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));
