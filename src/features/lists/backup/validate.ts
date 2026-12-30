import type { ShoppingBackup } from './types';

export function parseShoppingBackup(input: unknown): ShoppingBackup {
  if (!input || typeof input !== 'object') throw new Error('Backup inválido');
  const data = input as Partial<ShoppingBackup>;
  if (data.format !== 'mercavilo-shopping-backup' || data.version !== 1) {
    throw new Error('Formato ou versão de backup incompatível');
  }
  if (!Array.isArray(data.lists) || !Array.isArray(data.items)) {
    throw new Error('Backup sem listas ou itens');
  }
  if (typeof data.exportedAt !== 'string' || !Number.isFinite(Date.parse(data.exportedAt))) {
    throw new Error('Data de exportação inválida');
  }
  const listIds = new Set<number>();
  for (const list of data.lists) {
    const invalid = [
      !Number.isSafeInteger(list.id),
      list.id <= 0,
      typeof list.name !== 'string',
      !list.name.trim(),
      list.name.length > 200,
      listIds.has(list.id),
      list.plannedAt !== null && typeof list.plannedAt !== 'string',
      typeof list.createdAt !== 'string',
    ].some(Boolean);
    if (invalid) {
      throw new Error('Lista inválida ou duplicada no backup');
    }
    listIds.add(list.id);
  }
  if (!listIds.has(1)) throw new Error('Lista padrão ausente');
  const itemIds = new Set<number>();
  for (const item of data.items) {
    const invalid = [
      !Number.isSafeInteger(item.id),
      item.id <= 0,
      itemIds.has(item.id),
      !listIds.has(item.listId),
      typeof item.name !== 'string',
      !item.name.trim(),
      item.name.length > 200,
      item.checked !== 0 && item.checked !== 1,
      typeof item.quantity !== 'number',
      !Number.isFinite(item.quantity),
      item.quantity <= 0,
      typeof item.unit !== 'string',
      !item.unit.trim(),
      item.unit.length > 20,
      item.productId !== null && typeof item.productId !== 'string',
      item.selectedProductName !== null && typeof item.selectedProductName !== 'string',
      item.position !== null && !Number.isSafeInteger(item.position),
      typeof item.createdAt !== 'string',
    ].some(Boolean);
    if (invalid) {
      throw new Error('Item inválido ou duplicado no backup');
    }
    itemIds.add(item.id);
  }
  return data as ShoppingBackup;
}
