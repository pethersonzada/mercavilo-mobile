import { matchesVariant } from './variants';
import type { CatalogProduct } from './api';

const product = (name: string): CatalogProduct => ({
  id: name,
  name,
  searchName: name,
  quantity: null,
  unit: null,
  category: null,
  brand: null,
  barcodes: [],
});

test('filters soda by named flavor and recognizes aliases', () => {
  expect(
    matchesVariant(product('Refrigerante Pepsi 2L'), 'Cola', ['Cola', 'Guaraná', 'Outros']),
  ).toBe(true);
  expect(
    matchesVariant(product('Refrigerante Guaraná 2L'), 'Cola', ['Cola', 'Guaraná', 'Outros']),
  ).toBe(false);
});

test('Other variants exclude known types', () => {
  const types = ['Cola', 'Guaraná', 'Outros'];
  expect(matchesVariant(product('Refrigerante Pepsi'), 'Outros', types)).toBe(false);
  expect(matchesVariant(product('Refrigerante Guaraná'), 'Outros', types)).toBe(false);
  expect(matchesVariant(product('Refrigerante Tônica'), 'Outros', types)).toBe(true);
});

test('matches accents and preserves unfiltered browsing', () => {
  expect(
    matchesVariant(product('Açaí com Guarana'), 'Com guaraná', ['Com guaraná', 'Outros']),
  ).toBe(true);
  expect(matchesVariant(product('Produto'), null, ['Outros'])).toBe(true);
});

test.each([
  ['Refrigerante Coca-Cola 2L', 'Cola'],
  ['Refrigerante Pepsi 2L', 'Cola'],
  ['Leite zero lactose 1L', 'Sem lactose'],
  ['Açaí sem açúcar 500ml', 'Zero açúcar'],
  ['Café em grãos 500g', 'Em grãos'],
  ['Refrigerante Sprite 2L', 'Limão'],
])('accepts server-side variant aliases in the client for %s', (name, variant) => {
  expect(matchesVariant(product(name), variant, [variant, 'Outros'])).toBe(true);
});
