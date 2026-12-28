import { presentProduct, uniqueProductsById } from './presentation';
import type { CatalogProduct } from './api';

const product: CatalogProduct = {
  id: '1',
  name: 'Feijão branco - commodities',
  searchName: 'feijao branco',
  quantity: '1',
  unit: 'kg',
  brand: null,
  category: { name: 'Mercearia' },
  barcodes: [],
};

test('keeps the original database name while hiding technical taxonomy', () => {
  expect(presentProduct(product)).toEqual({
    displayName: 'Feijão branco',
    originalName: 'Feijão branco - commodities',
    brand: null,
    category: 'Mercearia',
    packageLabel: '1 kg',
  });
});

test('preserves meaningful product names and handles missing package fields', () => {
  expect(
    presentProduct({ ...product, name: 'Açaí tradicional', quantity: null, unit: null })
      .displayName,
  ).toBe('Açaí tradicional');
  expect(presentProduct({ ...product, quantity: null, unit: null }).packageLabel).toBeNull();
});

test('deduplicates repeated product ids while preserving order and distinct variants', () => {
  const second = { ...product, id: '2', name: 'Feijão preto' };
  expect(uniqueProductsById([product, product, second]).map((item) => item.id)).toEqual(['1', '2']);
});
