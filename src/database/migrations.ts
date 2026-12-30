import type { SQLiteDatabase } from 'expo-sqlite';

export type LocalMigration = {
  version: number;
  execute: (db: SQLiteDatabase) => Promise<void>;
};

export const localMigrations: readonly LocalMigration[] = [
  {
    version: 1,
    execute: async (db) => {
      // Preservar os itens e as seleções de catálogo da versão 0.1.6.
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS shopping_lists (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, planned_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      );
      await db.execAsync(
        "INSERT OR IGNORE INTO shopping_lists (id, name) VALUES (1, 'Minha lista')",
      );
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS shopping_items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, product_id TEXT, checked INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      );
      const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(shopping_items)');
      if (!columns.some((column) => column.name === 'list_id')) {
        await db.execAsync(
          'ALTER TABLE shopping_items ADD COLUMN list_id INTEGER NOT NULL DEFAULT 1',
        );
      }
      if (!columns.some((column) => column.name === 'quantity')) {
        await db.execAsync(
          'ALTER TABLE shopping_items ADD COLUMN quantity REAL NOT NULL DEFAULT 1',
        );
      }
      if (!columns.some((column) => column.name === 'unit')) {
        await db.execAsync("ALTER TABLE shopping_items ADD COLUMN unit TEXT NOT NULL DEFAULT 'un'");
      }
      await db.execAsync('UPDATE shopping_items SET list_id = 1 WHERE list_id IS NULL');
    },
  },
  {
    version: 2,
    execute: async (db) => {
      const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(shopping_items)');
      if (!columns.some((column) => column.name === 'position')) {
        await db.execAsync('ALTER TABLE shopping_items ADD COLUMN position INTEGER');
      }
      // A ordem anterior era por id decrescente em cada grupo.
      await db.execAsync('UPDATE shopping_items SET position = -id WHERE position IS NULL');
    },
  },
  {
    version: 3,
    execute: async (db) => {
      const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(shopping_items)');
      if (!columns.some((column) => column.name === 'selected_product_name')) {
        await db.execAsync('ALTER TABLE shopping_items ADD COLUMN selected_product_name TEXT');
      }
    },
  },
];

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
