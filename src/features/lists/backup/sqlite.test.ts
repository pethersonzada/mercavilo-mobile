import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getLocalDatabase } from '../../../database/client';
import { applyMigrations } from '../../../database/migrations';
import { createShoppingBackup } from './export';
import { restoreShoppingBackup } from './restore';

jest.mock('../../../database/client', () => ({ getLocalDatabase: jest.fn() }));

function sqliteAdapter(raw: DatabaseSync): SQLiteDatabase {
  const transaction = async (action: (database: SQLiteDatabase) => Promise<void>) => {
    raw.exec('BEGIN IMMEDIATE');
    try {
      await action(adapter);
      raw.exec('COMMIT');
    } catch (error) {
      raw.exec('ROLLBACK');
      throw error;
    }
  };
  const adapter = {
    execAsync: async (query: string) => raw.exec(query),
    getFirstAsync: async (query: string, ...values: SQLInputValue[]) =>
      raw.prepare(query).get(...values) ?? null,
    getAllAsync: async (query: string, ...values: SQLInputValue[]) =>
      raw.prepare(query).all(...values),
    runAsync: async (query: string, ...values: SQLInputValue[]) =>
      raw.prepare(query).run(...values),
    withTransactionAsync: transaction,
    withExclusiveTransactionAsync: transaction,
  } as unknown as SQLiteDatabase;
  return adapter;
}

test('migrations da 0.1.6 e backup mantêm vínculos, Unicode e marcações em SQLite real', async () => {
  const old = new DatabaseSync(':memory:');
  const target = new DatabaseSync(':memory:');
  try {
    old.exec(`
      CREATE TABLE shopping_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, product_id TEXT,
        selected_product_name TEXT, checked INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      INSERT INTO shopping_items (id, name, product_id, selected_product_name, checked)
      VALUES (27, 'Feijão', 'produto-27', 'Feijão 1 kg', 1), (29, 'Arroz', NULL, NULL, 0);
    `);
    const sourceDb = sqliteAdapter(old);
    const targetDb = sqliteAdapter(target);
    await applyMigrations(sourceDb);
    await applyMigrations(sourceDb);
    expect(old.prepare('PRAGMA user_version').get()?.user_version).toBe(3);
    old.exec("UPDATE shopping_items SET quantity=2, unit='kg' WHERE id=27");
    old.exec("INSERT INTO shopping_lists (id, name) VALUES (2, 'Feira')");
    old.exec('UPDATE shopping_items SET list_id=2 WHERE id=29');
    jest.mocked(getLocalDatabase).mockResolvedValue(sourceDb);
    const backup = await createShoppingBackup();
    expect(backup.items).toEqual([
      expect.objectContaining({
        id: 27,
        name: 'Feijão',
        checked: 1,
        productId: 'produto-27',
        selectedProductName: 'Feijão 1 kg',
        quantity: 2,
        unit: 'kg',
        position: -27,
      }),
      expect.objectContaining({ id: 29, listId: 2, checked: 0 }),
    ]);
    await applyMigrations(targetDb);
    jest.mocked(getLocalDatabase).mockResolvedValue(targetDb);
    // Uma falha no INSERT do segundo item deve desfazer toda a restauração.
    target.exec(`CREATE TRIGGER falhar BEFORE INSERT ON shopping_items
      WHEN NEW.id=29 BEGIN SELECT RAISE(ABORT, 'Falha simulada'); END;`);
    await expect(restoreShoppingBackup(backup)).rejects.toThrow('Falha simulada');
    expect(target.prepare('SELECT COUNT(*) AS total FROM shopping_items').get()?.total).toBe(0);
    expect(target.prepare('SELECT COUNT(*) AS total FROM shopping_lists').get()?.total).toBe(1);
    target.exec('DROP TRIGGER falhar');
    await restoreShoppingBackup(backup);
    const restored = await createShoppingBackup();
    expect(restored.lists).toEqual(backup.lists);
    expect(restored.items).toEqual(backup.items);
    await expect(restoreShoppingBackup(backup)).rejects.toThrow('instalação sem listas');
  } finally {
    old.close();
    target.close();
  }
});
