import { getLocalDatabase } from '../../database/client';

export type ItemQuantity = {
  quantity: number;
  unit: string;
};

export async function updateShoppingItemQuantity(
  itemId: number,
  quantity: number,
  unit: string,
  listId = 1,
): Promise<void> {
  if (
    !Number.isSafeInteger(itemId) ||
    itemId <= 0 ||
    !Number.isSafeInteger(listId) ||
    listId <= 0
  ) {
    throw new Error('Item ou lista inválidos');
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error('Quantidade inválida');
  }
  const normalizedUnit = unit.trim();
  if (!normalizedUnit || normalizedUnit.length > 20) {
    throw new Error('Unidade inválida');
  }
  const db = await getLocalDatabase();
  const result = await db.runAsync(
    'UPDATE shopping_items SET quantity = ?, unit = ? WHERE id = ? AND list_id = ?',
    quantity,
    normalizedUnit,
    itemId,
    listId,
  );
  if (!result.changes) throw new Error('Item não encontrado');
}
