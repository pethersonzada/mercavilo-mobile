import { initializeLocalDatabase, verifyLocalDatabase } from '../src/database/client';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    getFirstAsync: jest.fn(async (query: string) =>
      query.startsWith('PRAGMA') ? { user_version: 0 } : { ok: 1 },
    ),
    closeAsync: jest.fn(async () => undefined),
  })),
}));

it('consulta SELECT 1 no adapter SQLite simulado sem criar tabelas', async () => {
  await initializeLocalDatabase();
  await expect(verifyLocalDatabase()).resolves.toBe(true);
});
