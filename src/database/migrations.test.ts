import type { SQLiteDatabase } from 'expo-sqlite';
import { applyMigrations } from './migrations';

const execAsync = jest.fn();
const getFirstAsync = jest.fn();
const getAllAsync = jest.fn();
const withTransactionAsync = jest.fn(async (run: () => Promise<void>) => run());

const db = {
  execAsync,
  getFirstAsync,
  getAllAsync,
  withTransactionAsync,
} as unknown as SQLiteDatabase;

beforeEach(() => {
  jest.clearAllMocks();
  getFirstAsync.mockResolvedValue({ user_version: 0 });
  getAllAsync.mockResolvedValue([{ name: 'id' }, { name: 'selected_product_name' }]);
});

test('adds list and quantity columns without deleting existing items', async () => {
  await applyMigrations(db);
  expect(execAsync).toHaveBeenCalledWith(
    expect.stringContaining('CREATE TABLE IF NOT EXISTS shopping_lists'),
  );
  expect(execAsync).toHaveBeenCalledWith(
    'ALTER TABLE shopping_items ADD COLUMN list_id INTEGER NOT NULL DEFAULT 1',
  );
  expect(execAsync).toHaveBeenCalledWith(
    'ALTER TABLE shopping_items ADD COLUMN quantity REAL NOT NULL DEFAULT 1',
  );
  expect(execAsync).toHaveBeenCalledWith(
    "ALTER TABLE shopping_items ADD COLUMN unit TEXT NOT NULL DEFAULT 'un'",
  );
  expect(execAsync).toHaveBeenCalledWith('PRAGMA user_version = 1');
  expect(execAsync).toHaveBeenCalledWith('PRAGMA user_version = 2');
  expect(execAsync).toHaveBeenCalledWith('ALTER TABLE shopping_items ADD COLUMN position INTEGER');
  expect(execAsync).toHaveBeenCalledWith(
    'UPDATE shopping_items SET position = -id WHERE position IS NULL',
  );
  expect(execAsync.mock.calls.flat().join(' ')).not.toMatch(
    /DROP TABLE|DELETE FROM shopping_items/,
  );
});

test('does not repeat a completed migration', async () => {
  getFirstAsync.mockResolvedValue({ user_version: 3 });
  await applyMigrations(db);
  expect(withTransactionAsync).not.toHaveBeenCalled();
});

test('does not recreate an existing list_id, quantity or unit column', async () => {
  getAllAsync
    .mockReset()
    .mockResolvedValue([
      { name: 'list_id' },
      { name: 'quantity' },
      { name: 'unit' },
      { name: 'position' },
      { name: 'selected_product_name' },
    ]);
  await applyMigrations(db);
  expect(execAsync.mock.calls.flat().join(' ')).not.toMatch(/ALTER TABLE/);
});

test('creates the items table on a fresh installation', async () => {
  getAllAsync.mockReset().mockResolvedValue([{ name: 'id' }, { name: 'name' }]);
  await applyMigrations(db);
  expect(execAsync).toHaveBeenCalledWith(
    expect.stringContaining('CREATE TABLE IF NOT EXISTS shopping_items'),
  );
  expect(execAsync).toHaveBeenCalledWith(
    "INSERT OR IGNORE INTO shopping_lists (id, name) VALUES (1, 'Minha lista')",
  );
});

test('adds the selected product name column when upgrading from version two', async () => {
  getFirstAsync.mockResolvedValue({ user_version: 2 });
  getAllAsync.mockResolvedValue([{ name: 'id' }]);
  await applyMigrations(db);
  expect(execAsync).toHaveBeenCalledWith(
    'ALTER TABLE shopping_items ADD COLUMN selected_product_name TEXT',
  );
  expect(execAsync).toHaveBeenCalledWith('PRAGMA user_version = 3');
});
