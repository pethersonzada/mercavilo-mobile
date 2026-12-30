import { environment, isApiUrlValid } from '../../config/environment';

export type CatalogProduct = {
  id: string;
  name: string;
  searchName: string;
  quantity: string | number | null;
  unit: string | null;
  category: { name: string } | null;
  brand: { name: string } | null;
  barcodes: { gtin: string }[];
};
export type CatalogPage = {
  items: CatalogProduct[];
  page: number;
  limit: number;
  hasMore: boolean;
};

export async function searchProducts(
  search: string,
  page = 1,
  variant?: string,
  signal?: AbortSignal,
): Promise<CatalogPage> {
  if (!isApiUrlValid(environment.apiUrl))
    throw new Error('Configure EXPO_PUBLIC_API_URL antes de consultar o catálogo.');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(cancel, environment.timeoutMs);
  try {
    const url =
      environment.apiUrl +
      '/products?search=' +
      encodeURIComponent(search.trim()) +
      '&page=' +
      page +
      '&limit=30' +
      (variant ? '&variant=' + encodeURIComponent(variant) : '');
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok)
      throw new Error('Falha ao consultar produtos (HTTP ' + response.status + ').');
    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== 'object' ||
      !('items' in data) ||
      !Array.isArray(data.items) ||
      !('hasMore' in data) ||
      typeof data.hasMore !== 'boolean' ||
      !('page' in data) ||
      typeof data.page !== 'number' ||
      !Number.isInteger(data.page) ||
      data.page < 1 ||
      !('limit' in data) ||
      typeof data.limit !== 'number' ||
      !Number.isInteger(data.limit) ||
      data.limit < 1
    )
      throw new Error('Resposta inválida do catálogo.');
    if (
      !data.items.every(
        (item: unknown) =>
          item !== null &&
          typeof item === 'object' &&
          'id' in item &&
          typeof item.id === 'string' &&
          item.id.trim().length > 0 &&
          'name' in item &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0 &&
          'brand' in item &&
          (item.brand === null ||
            (typeof item.brand === 'object' &&
              'name' in item.brand &&
              typeof item.brand.name === 'string')) &&
          'category' in item &&
          (item.category === null ||
            (typeof item.category === 'object' &&
              'name' in item.category &&
              typeof item.category.name === 'string')) &&
          'barcodes' in item &&
          Array.isArray(item.barcodes) &&
          item.barcodes.every(
            (barcode: unknown) =>
              barcode !== null &&
              typeof barcode === 'object' &&
              'gtin' in barcode &&
              typeof barcode.gtin === 'string',
          ),
      )
    ) {
      throw new Error('O catálogo retornou produtos incompletos.');
    }
    return data as CatalogPage;
  } catch (error) {
    if (signal?.aborted) throw new Error('Consulta cancelada.');
    if (controller.signal.aborted) throw new Error('A consulta demorou demais. Tente novamente.');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
}
