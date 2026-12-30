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

test('omits the variant parameter when no type is selected', async () => {
  respond([product]);
  await searchProducts('arroz', 2);
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('search=arroz&page=2&limit=30'),
    expect.any(Object),
  );
  expect((global.fetch as jest.Mock).mock.calls[0][0]).not.toContain('variant=');
});

test('sends the selected variant to the API before pagination', async () => {
  respond([product]);
  await searchProducts('arroz', 2, 'Integral');
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('search=arroz&page=2&limit=30&variant=Integral'),
    expect.any(Object),
  );
});

test('encodes variants containing spaces and accents', async () => {
  respond([product]);
  await searchProducts('café', 1, 'Torrado e moído');
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('variant=Torrado%20e%20mo%C3%ADdo'),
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

test('rejects a malformed pagination envelope', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ items: [product], page: 1, limit: 30, hasMore: 'false' }),
  } as Response);
  await expect(searchProducts('arroz')).rejects.toThrow('Resposta inválida do catálogo');
});

test('reports a server error without treating it as a timeout', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 503 } as Response);
  await expect(searchProducts('arroz')).rejects.toThrow('HTTP 503');
});

test('rejects products with missing names or identifiers', async () => {
  respond([{ ...product, id: null }]);
  await expect(searchProducts('arroz')).rejects.toThrow('produtos incompletos');
});

test('rejects invalid page and limit numbers', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ items: [product], page: 0, limit: 30, hasMore: false }),
  } as Response);
  await expect(searchProducts('arroz')).rejects.toThrow('Resposta inválida do catálogo');
});

test('rejects malformed product barcodes', async () => {
  respond([{ ...product, barcodes: [{ gtin: 123 }] }]);
  await expect(searchProducts('arroz')).rejects.toThrow('produtos incompletos');
});

test('rejects nonnumeric pagination values', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ items: [product], page: '1', limit: 30, hasMore: false }),
  } as Response);
  await expect(searchProducts('arroz')).rejects.toThrow('Resposta inválida do catálogo');
});

test('rejects a product with missing barcode collection', async () => {
  respond([{ ...product, barcodes: undefined }]);
  await expect(searchProducts('arroz')).rejects.toThrow('produtos incompletos');
});

test('cancels the underlying request when the search changes', async () => {
  const cancellation = new AbortController();
  const fetchMock = jest.spyOn(global, 'fetch').mockImplementation((_url, options) => {
    return new Promise((_resolve, reject) => {
      options?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    });
  });
  const pending = searchProducts('arroz', 1, 'Integral', cancellation.signal);
  cancellation.abort();
  await expect(pending).rejects.toThrow('Consulta cancelada');
  expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
