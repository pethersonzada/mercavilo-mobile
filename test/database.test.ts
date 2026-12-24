import { initializeLocalDatabase, verifyLocalDatabase } from '../src/database/client';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    getFirstAsync: jest.fn(async (query: string) =>
      query.startsWith('PRAGMA') ? { user_version: 0 } : { ok: 1 },
    ),
    getAllAsync: jest.fn(async () => [{ name: 'id' }]),
    execAsync: jest.fn(async () => undefined),
    withTransactionAsync: jest.fn(async (run: () => Promise<void>) => run()),
    closeAsync: jest.fn(async () => undefined),
  })),
}));

it('inicializa as migrações e consulta SELECT 1 no adapter SQLite simulado', async () => {
  await initializeLocalDatabase();
  await expect(verifyLocalDatabase()).resolves.toBe(true);
});
