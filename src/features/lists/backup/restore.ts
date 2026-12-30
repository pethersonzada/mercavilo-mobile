import { getLocalDatabase } from '../../../database/client';
import { parseShoppingBackup } from './validate';

export async function restoreShoppingBackup(input: unknown): Promise<void> {
  const backup = parseShoppingBackup(input);
  const db = await getLocalDatabase();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const existing = await txn.getFirstAsync<{ total: number }>(
      'SELECT (SELECT COUNT(*) FROM shopping_items) + (SELECT COUNT(*) FROM shopping_lists WHERE id <> 1 OR name <> ? OR planned_at IS NOT NULL) AS total',
      'Minha lista',
    );
    if (!existing || existing.total !== 0) {
      throw new Error('A restauração exige uma instalação sem listas ou itens existentes');
    }

    await txn.runAsync('DELETE FROM shopping_lists WHERE id = 1');
    for (const list of backup.lists) {
      await txn.runAsync(
        'INSERT INTO shopping_lists (id, name, planned_at, created_at) VALUES (?, ?, ?, ?)',
        list.id,
        list.name,
        list.plannedAt,
        list.createdAt,
      );
    }
    for (const item of backup.items) {
      await txn.runAsync(
        'INSERT INTO shopping_items (id, list_id, name, product_id, selected_product_name, checked, quantity, unit, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        item.id,
        item.listId,
        item.name,
        item.productId,
        item.selectedProductName,
        item.checked,
        item.quantity,
        item.unit,
        item.position,
        item.createdAt,
      );
    }
  });
}
