import { getLocalDatabase } from '../../database/client';

export async function moveShoppingItem(
  itemId: number,
  listId: number,
  direction: 'up' | 'down',
): Promise<void> {
  if (
    !Number.isSafeInteger(itemId) ||
    itemId <= 0 ||
    !Number.isSafeInteger(listId) ||
    listId <= 0
  ) {
    throw new Error('Item ou lista inválidos');
  }
  if (direction !== 'up' && direction !== 'down') throw new Error('Direção inválida');
  const db = await getLocalDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const items = await tx.getAllAsync<{ id: number; position: number }>(
      'SELECT id, COALESCE(position, -id) AS position FROM shopping_items WHERE list_id = ? AND checked = (SELECT checked FROM shopping_items WHERE id = ? AND list_id = ?) ORDER BY COALESCE(position, -id) ASC, id DESC',
      listId,
      itemId,
      listId,
    );
    const index = items.findIndex((item) => item.id === itemId);
    if (index < 0) throw new Error('Item não encontrado');
    const otherIndex = index + (direction === 'up' ? -1 : 1);
    if (otherIndex < 0 || otherIndex >= items.length) return;
    const current = items[index];
    const other = items[otherIndex];
    if (!current || !other) throw new Error('Item não encontrado');
    await tx.runAsync(
      'UPDATE shopping_items SET position = ? WHERE id = ? AND list_id = ?',
      other.position,
      current.id,
      listId,
    );
    await tx.runAsync(
      'UPDATE shopping_items SET position = ? WHERE id = ? AND list_id = ?',
      current.position,
      other.id,
      listId,
    );
  });
}
