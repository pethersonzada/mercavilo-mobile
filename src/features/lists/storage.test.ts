import { getLocalDatabase } from '../../database/client';
import {
  addShoppingItem,
  deleteShoppingItem,
  getShoppingItems,
  selectShoppingProduct,
  toggleShoppingItem,
} from './storage';

jest.mock('../../database/client', () => ({ getLocalDatabase: jest.fn() }));

const execAsync = jest.fn();
const getAllAsync = jest.fn();
const getFirstAsync = jest.fn();
const runAsync = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (getLocalDatabase as jest.Mock).mockResolvedValue({
    execAsync,
    getAllAsync,
    getFirstAsync,
    runAsync,
  });
  getAllAsync.mockResolvedValue([{ name: 'id' }, { name: 'selected_product_name' }]);
  getFirstAsync.mockResolvedValue(null);
  runAsync.mockResolvedValue({ changes: 1 });
});

test('reuses an existing list item when a catalog product is selected', async () => {
  getFirstAsync.mockResolvedValue({ id: 12, checked: 0 });
  await addShoppingItem('Arroz', 'product-1', 'Arroz branco 1 kg');
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('UPDATE shopping_items SET checked = 0, product_id = ?'),
    'product-1',
    'Arroz branco 1 kg',
    12,
    1,
  );
  expect(runAsync).not.toHaveBeenCalledWith(
    expect.stringContaining('INSERT INTO'),
    expect.anything(),
    expect.anything(),
    expect.anything(),
  );
});

test('preserves existing selection when a generic item is added again', async () => {
  getFirstAsync.mockResolvedValue({ id: 12, checked: 0 });
  await addShoppingItem('Arroz');
  expect(runAsync).not.toHaveBeenCalled();
});

test('stores the selected variant without creating a new list item', async () => {
  await selectShoppingProduct(12, 'product-1', 'Arroz integral 1 kg');
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('UPDATE shopping_items SET product_id = ?, selected_product_name = ?'),
    'product-1',
    'Arroz integral 1 kg',
    12,
    1,
  );
});

test('reports when the original item no longer exists', async () => {
  runAsync.mockResolvedValue({ changes: 0 });
  await expect(selectShoppingProduct(12, 'product-1', 'Arroz branco')).rejects.toThrow(
    'Item não encontrado',
  );
});

test('migrates old lists to include the selected product name', async () => {
  getAllAsync.mockResolvedValueOnce([{ name: 'id' }, { name: 'product_id' }]);
  await getShoppingItems();
  expect(execAsync).toHaveBeenCalledWith(
    'ALTER TABLE shopping_items ADD COLUMN selected_product_name TEXT',
  );
});

test('rejects invalid catalog selections before writing to SQLite', async () => {
  await expect(selectShoppingProduct(0, 'product-1', 'Arroz')).rejects.toThrow(
    'Seleção de produto inválida',
  );
  await expect(selectShoppingProduct(12, ' ', 'Arroz')).rejects.toThrow(
    'Seleção de produto inválida',
  );
  await expect(selectShoppingProduct(12, 'product-1', ' ')).rejects.toThrow(
    'Seleção de produto inválida',
  );
  expect(runAsync).not.toHaveBeenCalled();
});

test('preserves the selected variant when reusing a purchased item', async () => {
  getFirstAsync.mockResolvedValue({ id: 12, checked: 1 });
  await addShoppingItem('Arroz', 'product-1', 'Arroz branco 1 kg · Marca Teste');
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('UPDATE shopping_items SET checked = 0, product_id = ?'),
    'product-1',
    'Arroz branco 1 kg · Marca Teste',
    12,
    1,
  );
});

test('rejects a catalog identifier without a selected product label', async () => {
  await expect(addShoppingItem('Arroz', 'product-1')).rejects.toThrow(
    'Nome do produto selecionado inválido',
  );
  expect(runAsync).not.toHaveBeenCalled();
});

test('trims the catalog identifier and label before inserting', async () => {
  await addShoppingItem('Arroz', ' product-1 ', ' Arroz branco 1 kg ');
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('INSERT INTO shopping_items'),
    'Arroz',
    'product-1',
    'Arroz branco 1 kg',
    1,
  );
});

test('filters items by the requested list', async () => {
  await getShoppingItems(3);
  expect(getAllAsync).toHaveBeenCalledWith(expect.stringContaining('WHERE list_id = ?'), 3);
});

test('does not reuse an item from another list', async () => {
  await addShoppingItem('Arroz', null, null, 3);
  expect(getFirstAsync).toHaveBeenCalledWith(
    expect.stringContaining('AND list_id = ?'),
    'Arroz',
    3,
  );
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('INSERT INTO shopping_items'),
    'Arroz',
    null,
    null,
    3,
  );
});

test('updates a catalog selection only in its original list', async () => {
  await selectShoppingProduct(12, 'product-3', 'Feijão preto 1 kg', 3);
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('AND list_id = ?'),
    'product-3',
    'Feijão preto 1 kg',
    12,
    3,
  );
});

test('returns quantity and unit from the selected list', async () => {
  await getShoppingItems(3);
  expect(getAllAsync).toHaveBeenCalledWith(
    expect.stringContaining('checked, quantity, unit, created_at AS createdAt'),
    3,
  );
});

test('rejects invalid list identifiers without touching SQLite', async () => {
  await expect(getShoppingItems(0)).rejects.toThrow('Lista inválida');
  await expect(addShoppingItem('Arroz', null, null, -1)).rejects.toThrow('Lista inválida');
  const invalidSelection = selectShoppingProduct(12, 'p1', 'Arroz', 1.5);
  await expect(invalidSelection).rejects.toThrow('Lista inválida');
  expect(getLocalDatabase).not.toHaveBeenCalled();
});

test('reports when an item is added to a missing list', async () => {
  runAsync.mockResolvedValueOnce({ changes: 0 });
  const insertion = addShoppingItem('Arroz', null, null, 9);
  await expect(insertion).rejects.toThrow('Lista não encontrada');
});

test('rejects changing an item from another list', async () => {
  runAsync.mockResolvedValue({ changes: 0 });
  const toggling = toggleShoppingItem(12, true, 3);
  await expect(toggling).rejects.toThrow('Item não encontrado');
  expect(runAsync).toHaveBeenCalledWith(expect.stringContaining('AND list_id = ?'), 1, 12, 3);
});

test('rejects deleting an item from another list', async () => {
  runAsync.mockResolvedValue({ changes: 0 });
  const removal = deleteShoppingItem(12, 3);
  await expect(removal).rejects.toThrow('Item não encontrado');
  expect(runAsync).toHaveBeenCalledWith(expect.stringContaining('AND list_id = ?'), 12, 3);
});

test('matches catalog items by product identity or an unlinked generic item, never another brand', async () => {
  await addShoppingItem('Feijão branco', 'brand-2', 'Feijão branco · Marca B', 3);
  expect(getFirstAsync).toHaveBeenCalledWith(
    expect.stringContaining('product_id = ? OR (product_id IS NULL'),
    3,
    'brand-2',
    'Feijão branco',
    'brand-2',
  );
  expect(runAsync).toHaveBeenCalledWith(
    expect.stringContaining('INSERT INTO shopping_items'),
    'Feijão branco',
    'brand-2',
    'Feijão branco · Marca B',
    3,
  );
});
