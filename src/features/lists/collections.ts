import { getLocalDatabase } from '../../database/client';

export type ShoppingList = {
  id: number;
  name: string;
  plannedAt: string | null;
  createdAt: string;
};

function validName(name: string): string {
  const value = name.trim();
  if (!value || value.length > 200) throw new Error('Nome inválido');
  return value;
}

function validId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Lista inválida');
}

export async function getShoppingLists(): Promise<ShoppingList[]> {
  const db = await getLocalDatabase();
  return db.getAllAsync<ShoppingList>(
    'SELECT id, name, planned_at AS plannedAt, created_at AS createdAt FROM shopping_lists ORDER BY id',
  );
}

export async function createShoppingList(name: string): Promise<number> {
  const value = validName(name);
  const db = await getLocalDatabase();
  const result = await db.runAsync('INSERT INTO shopping_lists (name) VALUES (?)', value);
  return result.lastInsertRowId;
}

export async function renameShoppingList(id: number, name: string): Promise<void> {
  validId(id);
  const value = validName(name);
  const db = await getLocalDatabase();
  const result = await db.runAsync('UPDATE shopping_lists SET name = ? WHERE id = ?', value, id);
  if (!result.changes) throw new Error('Lista não encontrada');
}

export async function deleteShoppingList(id: number): Promise<void> {
  validId(id);
  if (id === 1) throw new Error('A lista padrão deve ser preservada');
  const db = await getLocalDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync('DELETE FROM shopping_items WHERE list_id = ?', id);
    const result = await transaction.runAsync('DELETE FROM shopping_lists WHERE id = ?', id);
    if (!result.changes) throw new Error('Lista não encontrada');
  });
}
