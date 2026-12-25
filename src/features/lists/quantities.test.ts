import { getLocalDatabase } from '../../database/client';
import { updateShoppingItemQuantity } from './quantities';

jest.mock('../../database/client', () => ({ getLocalDatabase: jest.fn() }));

const runAsync = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  runAsync.mockResolvedValue({ changes: 1 });
  (getLocalDatabase as jest.Mock).mockResolvedValue({ runAsync });
});

test('updates quantity and normalized unit only within its list', async () => {
  await updateShoppingItemQuantity(12, 2.5, ' kg ', 3);
  expect(runAsync).toHaveBeenCalledWith(
    'UPDATE shopping_items SET quantity = ?, unit = ? WHERE id = ? AND list_id = ?',
    2.5,
    'kg',
    12,
    3,
  );
});

test('rejects zero, negative and non-finite quantities', async () => {
  for (const quantity of [0, -1, Infinity, NaN]) {
    await expect(updateShoppingItemQuantity(12, quantity, 'kg')).rejects.toThrow(
      'Quantidade inválida',
    );
  }
  expect(runAsync).not.toHaveBeenCalled();
});

test('rejects invalid item or list identifiers', async () => {
  const invalidItem = updateShoppingItemQuantity(0, 1, 'un');
  await expect(invalidItem).rejects.toThrow('Item ou lista inválidos');
  const invalidList = updateShoppingItemQuantity(12, 1, 'un', -1);
  await expect(invalidList).rejects.toThrow('Item ou lista inválidos');
  expect(runAsync).not.toHaveBeenCalled();
});

test('rejects invalid units', async () => {
  await expect(updateShoppingItemQuantity(12, 1, ' ')).rejects.toThrow('Unidade inválida');
  const longUnit = updateShoppingItemQuantity(12, 1, 'x'.repeat(21));
  await expect(longUnit).rejects.toThrow('Unidade inválida');
  expect(runAsync).not.toHaveBeenCalled();
});

test('reports an item absent from the selected list', async () => {
  runAsync.mockResolvedValue({ changes: 0 });
  const missingItem = updateShoppingItemQuantity(12, 1, 'un', 3);
  await expect(missingItem).rejects.toThrow('Item não encontrado');
});
