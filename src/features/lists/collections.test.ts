import { getLocalDatabase } from '../../database/client';
import {
  createShoppingList,
  deleteShoppingList,
  getShoppingLists,
  renameShoppingList,
} from './collections';

jest.mock('../../database/client', () => ({ getLocalDatabase: jest.fn() }));

const runAsync = jest.fn();
const getAllAsync = jest.fn();
const withExclusiveTransactionAsync = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  runAsync.mockResolvedValue({ changes: 1, lastInsertRowId: 2 });
  withExclusiveTransactionAsync.mockImplementation(
    async (callback: (transaction: { runAsync: typeof runAsync }) => Promise<void>) =>
      callback({ runAsync }),
  );
  (getLocalDatabase as jest.Mock).mockResolvedValue({
    runAsync,
    getAllAsync,
    withExclusiveTransactionAsync,
  });
});

test('creates a list with a trimmed name', async () => {
  await expect(createShoppingList(' Feira ')).resolves.toBe(2);
  expect(runAsync).toHaveBeenCalledWith('INSERT INTO shopping_lists (name) VALUES (?)', 'Feira');
});

test('rejects empty names', async () => {
  await expect(createShoppingList(' ')).rejects.toThrow('Nome inválido');
  expect(runAsync).not.toHaveBeenCalled();
});

test('returns stored lists', async () => {
  const lists = [{ id: 1, name: 'Minha lista', plannedAt: null, createdAt: '2026-12-24' }];
  getAllAsync.mockResolvedValue(lists);
  await expect(getShoppingLists()).resolves.toEqual(lists);
});

test('renames only the requested list', async () => {
  await renameShoppingList(2, ' Feira ');
  expect(runAsync).toHaveBeenCalledWith(
    'UPDATE shopping_lists SET name = ? WHERE id = ?',
    'Feira',
    2,
  );
});

test('deletes the list and its items in one transaction', async () => {
  await deleteShoppingList(2);
  expect(withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
  expect(runAsync).toHaveBeenNthCalledWith(1, 'DELETE FROM shopping_items WHERE list_id = ?', 2);
  expect(runAsync).toHaveBeenNthCalledWith(2, 'DELETE FROM shopping_lists WHERE id = ?', 2);
});

test('protects the default list during integration', async () => {
  await expect(deleteShoppingList(1)).rejects.toThrow('A lista padrão deve ser preservada');
  expect(runAsync).not.toHaveBeenCalled();
});

test('reports a missing list', async () => {
  runAsync.mockResolvedValue({ changes: 0 });
  await expect(renameShoppingList(2, 'Feira')).rejects.toThrow('Lista não encontrada');
  await expect(deleteShoppingList(2)).rejects.toThrow('Lista não encontrada');
});
