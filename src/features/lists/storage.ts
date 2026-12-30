import { getLocalDatabase } from '../../database/client';
export type ShoppingItem = {
  id: number;
  name: string;
  productId: string | null;
  selectedProductName: string | null;
  checked: number;
  quantity?: number;
  unit?: string;
  createdAt: string;
};
function validateListId(listId: number): void {
  if (!Number.isSafeInteger(listId) || listId <= 0) {
    throw new Error('Lista inválida');
  }
}
async function database() {
  const db = await getLocalDatabase();
  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS shopping_items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, product_id TEXT, checked INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  );
  const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(shopping_items)');
  if (!columns.some((column) => column.name === 'selected_product_name')) {
    try {
      await db.execAsync('ALTER TABLE shopping_items ADD COLUMN selected_product_name TEXT');
    } catch (error) {
      const currentColumns = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(shopping_items)',
      );
      if (!currentColumns.some((column) => column.name === 'selected_product_name')) throw error;
    }
  }
  return db;
}
export async function getShoppingItems(listId = 1): Promise<ShoppingItem[]> {
  validateListId(listId);
  const db = await database();
  return db.getAllAsync<ShoppingItem>(
    'SELECT id, name, product_id AS productId, selected_product_name AS selectedProductName, checked, quantity, unit, created_at AS createdAt FROM shopping_items WHERE list_id = ? ORDER BY checked ASC, COALESCE(position, -id) ASC, id DESC',
    listId,
  );
}
export async function addShoppingItem(
  name: string,
  productId: string | null = null,
  productName: string | null = null,
  listId = 1,
): Promise<void> {
  validateListId(listId);
  const value = name.trim();
  if (!value || value.length > 200) throw new Error('Nome inválido');
  const selectedId = productId?.trim() || null;
  const selectedName = productName?.trim() || null;
  if (selectedId && !selectedName) throw new Error('Nome do produto selecionado inválido');
  const db = await database();
  const existing = selectedId
    ? await db.getFirstAsync<{ id: number; checked: number }>(
        'SELECT id, checked FROM shopping_items WHERE list_id = ? AND (product_id = ? OR (product_id IS NULL AND LOWER(TRIM(name)) = LOWER(?))) ORDER BY CASE WHEN product_id = ? THEN 0 ELSE 1 END, id LIMIT 1',
        listId,
        selectedId,
        value,
        selectedId,
      )
    : await db.getFirstAsync<{ id: number; checked: number }>(
        'SELECT id, checked FROM shopping_items WHERE LOWER(TRIM(name)) = LOWER(?) AND list_id = ? LIMIT 1',
        value,
        listId,
      );
  if (existing) {
    if (selectedId) {
      await db.runAsync(
        'UPDATE shopping_items SET checked = 0, product_id = ?, selected_product_name = ? WHERE id = ? AND list_id = ?',
        selectedId,
        selectedName,
        existing.id,
        listId,
      );
    } else if (existing.checked) {
      await db.runAsync(
        'UPDATE shopping_items SET checked = 0 WHERE id = ? AND list_id = ?',
        existing.id,
        listId,
      );
    }
    return;
  }
  const result = await db.runAsync(
    'INSERT INTO shopping_items (name, product_id, selected_product_name, list_id) SELECT ?, ?, ?, id FROM shopping_lists WHERE id = ?',
    value,
    selectedId,
    selectedId ? selectedName : null,
    listId,
  );
  if (result.changes === 0) throw new Error('Lista não encontrada');
}
export async function toggleShoppingItem(id: number, checked: boolean, listId = 1): Promise<void> {
  validateListId(listId);
  const db = await database();
  const result = await db.runAsync(
    'UPDATE shopping_items SET checked = ? WHERE id = ? AND list_id = ?',
    checked ? 1 : 0,
    id,
    listId,
  );
  if (result.changes === 0) throw new Error('Item não encontrado');
}
export async function deleteShoppingItem(id: number, listId = 1): Promise<void> {
  validateListId(listId);
  const db = await database();
  const result = await db.runAsync(
    'DELETE FROM shopping_items WHERE id = ? AND list_id = ?',
    id,
    listId,
  );
  if (result.changes === 0) throw new Error('Item não encontrado');
}

export async function selectShoppingProduct(
  itemId: number,
  productId: string,
  productName: string,
  listId = 1,
): Promise<void> {
  validateListId(listId);
  const selectedName = productName.trim();
  if (!Number.isSafeInteger(itemId) || itemId <= 0 || !productId.trim() || !selectedName) {
    throw new Error('Seleção de produto inválida');
  }
  const db = await database();
  const result = await db.runAsync(
    'UPDATE shopping_items SET product_id = ?, selected_product_name = ? WHERE id = ? AND list_id = ?',
    productId.trim(),
    selectedName,
    itemId,
    listId,
  );
  if (result.changes === 0) throw new Error('Item não encontrado');
}
