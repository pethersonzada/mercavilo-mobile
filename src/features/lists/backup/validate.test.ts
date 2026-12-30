import { parseShoppingBackup } from './validate';

const valid = {
  format: 'mercavilo-shopping-backup',
  version: 1,
  exportedAt: '2026-12-29T00:00:00.000Z',
  lists: [{ id: 1, name: 'Minha lista', plannedAt: null, createdAt: '2026-12-01' }],
  items: [
    {
      id: 2,
      listId: 1,
      name: 'Feijão',
      productId: null,
      selectedProductName: null,
      checked: 0,
      quantity: 2,
      unit: 'kg',
      position: -2,
      createdAt: '2026-12-01',
    },
  ],
};

test('aceita um backup versionado com lista padrão e itens', () => {
  expect(parseShoppingBackup(valid).items).toHaveLength(1);
});

test('rejeita versões desconhecidas', () => {
  expect(() => parseShoppingBackup({ ...valid, version: 2 })).toThrow('incompatível');
});

test('rejeita item vinculado a lista inexistente', () => {
  const backup = { ...valid, items: [{ ...valid.items[0], listId: 9 }] };
  expect(() => parseShoppingBackup(backup)).toThrow('Item inválido');
});

test('rejeita IDs duplicados', () => {
  const backup = { ...valid, items: [...valid.items, valid.items[0]] };
  expect(() => parseShoppingBackup(backup)).toThrow('duplicado');
});

test('rejeita backup sem lista padrão', () => {
  expect(() => parseShoppingBackup({ ...valid, lists: [] })).toThrow('Lista padrão');
});
