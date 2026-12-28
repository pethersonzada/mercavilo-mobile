import { getLocalDatabase } from '../../database/client';
import { moveShoppingItem } from './reorder';

jest.mock('../../database/client', () => ({ getLocalDatabase: jest.fn() }));

const getAllAsync = jest.fn();
const runAsync = jest.fn();
const withExclusiveTransactionAsync = jest.fn(async (callback: (tx: unknown) => Promise<void>) =>
  callback({ getAllAsync, runAsync }),
);

beforeEach(() => {
  jest.clearAllMocks();
  (getLocalDatabase as jest.Mock).mockResolvedValue({ withExclusiveTransactionAsync });
  getAllAsync.mockResolvedValue([
    { id: 3, position: -3 },
    { id: 2, position: -2 },
    { id: 1, position: -1 },
  ]);
});

test('moves an item down by swapping positions inside the selected list', async () => {
  await moveShoppingItem(3, 4, 'down');
  expect(runAsync).toHaveBeenNthCalledWith(
    1,
    expect.stringContaining('SET position = ?'),
    -2,
    3,
    4,
  );
  expect(runAsync).toHaveBeenNthCalledWith(
    2,
    expect.stringContaining('SET position = ?'),
    -3,
    2,
    4,
  );
});

test('does not move past the first item', async () => {
  await moveShoppingItem(3, 4, 'up');
  expect(runAsync).not.toHaveBeenCalled();
});

test('rejects an item that does not belong to the selected list', async () => {
  await expect(moveShoppingItem(8, 4, 'down')).rejects.toThrow('Item não encontrado');
  expect(runAsync).not.toHaveBeenCalled();
});

test('rejects invalid identifiers without opening the database', async () => {
  await expect(moveShoppingItem(0, 4, 'up')).rejects.toThrow('Item ou lista inválidos');
  await expect(moveShoppingItem(1, 0, 'up')).rejects.toThrow('Item ou lista inválidos');
  expect(getLocalDatabase).not.toHaveBeenCalled();
});
