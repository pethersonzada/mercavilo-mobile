import * as SQLite from 'expo-sqlite';
import { applyMigrations } from './migrations';

let pendingDatabase: Promise<SQLite.SQLiteDatabase> | undefined;

export function getLocalDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!pendingDatabase) {
    pendingDatabase = SQLite.openDatabaseAsync('mercavilo.db')
      .then(async (db) => {
        await applyMigrations(db);
        return db;
      })
      .catch((error: unknown) => {
      pendingDatabase = undefined; // permite tentar novamente após erro transitório
      throw error;
    });
  }
  return pendingDatabase;
}

export async function verifyLocalDatabase(): Promise<boolean> {
  const db = await getLocalDatabase();
  const result = await db.getFirstAsync<{ ok: number }>('SELECT 1 AS ok');
  return result?.ok === 1;
}

export async function initializeLocalDatabase(): Promise<void> {
  const db = await getLocalDatabase();
  if (!(await verifyLocalDatabase()))
    throw new Error('SQLite não respondeu à consulta de verificação.');
}

export async function closeLocalDatabase(): Promise<void> {
  if (!pendingDatabase) return;
  const database = pendingDatabase;
  pendingDatabase = undefined;
  await (await database).closeAsync();
}
