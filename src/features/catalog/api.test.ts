import { searchProducts } from './api';

jest.mock('../../config/environment', () => ({
  environment: { apiUrl: 'https://catalog.example.test', timeoutMs: 1000 },
  isApiUrlValid: () => true,
}));

const product = {
  id: 'product-1',
  name: 'Arroz branco 1 kg',
  searchName: 'arroz branco 1 kg',
  quantity: '1',
  unit: 'kg',
  category: { name: 'Mercearia' },
  brand: { name: 'Marca Teste' },
  barcodes: [],
};

beforeEach(() => {
  jest.restoreAllMocks();
});

function respond(items: unknown[]) {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ items, page: 1, limit: 30, hasMore: false }),
  } as Response);
}

test('accepts a product with valid brand and category', async () => {
  respond([product]);
  const result = await searchProducts('arroz');
  expect(result.items[0]?.brand?.name).toBe('Marca Teste');
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('search=arroz&page=1&limit=30'),
    expect.any(Object),
  );
});

test('accepts a product without a registered brand or category', async () => {
  respond([{ ...product, brand: null, category: null }]);
  await expect(searchProducts('arroz')).resolves.toMatchObject({ items: [{ id: 'product-1' }] });
});

test('encodes accented searches and forwards the requested page', async () => {
  respond([product]);
  await searchProducts('café com leite', 3);
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('search=caf%C3%A9%20com%20leite&page=3&limit=30'),
    expect.any(Object),
  );
});

test.each([
  [{ ...product, id: ' ' }],
  [{ ...product, name: '' }],
  [{ ...product, brand: { name: 42 } }],
  [{ ...product, category: { name: null } }],
  [{ ...product, brand: undefined }],
])('rejects incomplete catalog product %#', async (invalid) => {
  respond([invalid]);
  await expect(searchProducts('arroz')).rejects.toThrow('produtos incompletos');
});
