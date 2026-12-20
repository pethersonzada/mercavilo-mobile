import type { SQLiteDatabase } from 'expo-sqlite';

// Nenhuma migration de negócio está autorizada nesta etapa.
export type LocalMigration = { version: number; execute: (db: SQLiteDatabase) => Promise<void> };
export const localMigrations: readonly LocalMigration[] = [];

export async function applyMigrations(db: SQLiteDatabase): Promise<void> {
  const current = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = current?.user_version ?? 0;
  for (const migration of [...localMigrations].sort((a, b) => a.version - b.version)) {
    if (migration.version <= version) continue;
    await db.withTransactionAsync(async () => {
      await migration.execute(db);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    version = migration.version;
  }
}
