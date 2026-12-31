import { getLocalDatabase } from '../../../database/client';
import { restoreShoppingBackup } from './restore';

jest.mock('../../../database/client', () => ({
  getLocalDatabase: jest.fn(),
}));

const backup = {
  format: 'mercavilo-shopping-backup',
  version: 1,
  exportedAt: '2026-12-29T00:00:00.000Z',
  lists: [
    { id: 1, name: 'Minha lista', plannedAt: null, createdAt: '2026-12-01' },
    { id: 2, name: 'Feira', plannedAt: null, createdAt: '2026-12-01' },
  ],
  items: [
    {
      id: 3,
      listId: 2,
      name: 'Feijão',
      productId: null,
      selectedProductName: null,
      checked: 1,
      quantity: 2,
      unit: 'kg',
      position: -3,
      createdAt: '2026-12-01',
    },
  ],
};

const getFirstAsync = jest.fn();
const runAsync = jest.fn();
const txn = { getFirstAsync, runAsync };
const withExclusiveTransactionAsync = jest.fn(
  async (callback: (transaction: typeof txn) => Promise<void>) => callback(txn),
);

beforeEach(() => {
  jest.resetAllMocks();
  getFirstAsync.mockResolvedValue({ total: 0 });
  runAsync.mockResolvedValue({});
  withExclusiveTransactionAsync.mockImplementation(async (callback) => callback(txn));
  jest.mocked(getLocalDatabase).mockResolvedValue({
    withExclusiveTransactionAsync,
  } as unknown as Awaited<ReturnType<typeof getLocalDatabase>>);
});

test('restaura múltiplas listas e preserva os dados do item', async () => {
  await restoreShoppingBackup(backup);
  expect(withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
  expect(runAsync).toHaveBeenCalledTimes(4);
  expect(runAsync).toHaveBeenLastCalledWith(
    expect.stringContaining('INSERT INTO shopping_items'),
    3,
    2,
    'Feijão',
    null,
    null,
    1,
    2,
    'kg',
    -3,
    '2026-12-01',
  );
});

test('recusa restauração quando existem dados locais', async () => {
  getFirstAsync.mockResolvedValue({ total: 1 });
  await expect(restoreShoppingBackup(backup)).rejects.toThrow('instalação sem listas');
  expect(runAsync).not.toHaveBeenCalled();
});

test('valida o backup antes de abrir o banco', async () => {
  await expect(restoreShoppingBackup({ ...backup, version: 99 })).rejects.toThrow('incompatível');
  expect(getLocalDatabase).not.toHaveBeenCalled();
});

test('propaga falha de gravação para a transação', async () => {
  runAsync.mockRejectedValueOnce(new Error('Falha SQLite'));
  await expect(restoreShoppingBackup(backup)).rejects.toThrow('Falha SQLite');
  expect(runAsync).toHaveBeenCalledTimes(1);
});

test('bloqueia uma segunda importação quando a primeira deixou dados', async () => {
  getFirstAsync.mockResolvedValueOnce({ total: 0 }).mockResolvedValueOnce({ total: 2 });
  await restoreShoppingBackup(backup);
  runAsync.mockClear();
  await expect(restoreShoppingBackup(backup)).rejects.toThrow('instalação sem listas');
  expect(runAsync).not.toHaveBeenCalled();
});
