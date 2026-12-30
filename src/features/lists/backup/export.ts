import { getLocalDatabase } from '../../../database/client';
import { parseShoppingBackup } from './validate';
import type { BackupItem, BackupList, ShoppingBackup } from './types';

export async function createShoppingBackup(): Promise<ShoppingBackup> {
  const db = await getLocalDatabase();
  let lists: BackupList[] = [];
  let items: BackupItem[] = [];
  await db.withExclusiveTransactionAsync(async (txn) => {
    lists = await txn.getAllAsync<BackupList>(
      'SELECT id, name, planned_at AS plannedAt, created_at AS createdAt FROM shopping_lists ORDER BY id',
    );
    items = await txn.getAllAsync<BackupItem>(
      'SELECT id, list_id AS listId, name, product_id AS productId, selected_product_name AS selectedProductName, checked, quantity, unit, position, created_at AS createdAt FROM shopping_items ORDER BY list_id, position, id',
    );
  });
  return parseShoppingBackup({
    format: 'mercavilo-shopping-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    lists,
    items,
  });
}
