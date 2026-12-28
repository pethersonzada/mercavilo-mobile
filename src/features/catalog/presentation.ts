import type { CatalogProduct } from './api';

export type ProductPresentation = {
  displayName: string;
  originalName: string;
  brand: string | null;
  category: string | null;
  packageLabel: string | null;
};

/** Keep source names intact; remove internal taxonomy only from customer-facing labels. */
export function presentProduct(product: CatalogProduct): ProductPresentation {
  const originalName = product.name.trim();
  const displayName =
    originalName
      .replace(/\bcommodit(?:y|ies)\b/gi, '')
      .replace(/\s*[-–|/]\s*[-–|/]*/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim() || originalName;
  const quantity = product.quantity == null ? '' : String(product.quantity).trim();
  const unit = product.unit?.trim() ?? '';
  return {
    displayName,
    originalName,
    brand: product.brand?.name?.trim() || null,
    category: product.category?.name?.trim() || null,
    packageLabel: quantity && unit ? quantity + ' ' + unit : quantity || unit || null,
  };
}

export function uniqueProductsById(products: CatalogProduct[]): CatalogProduct[] {
  const seen = new Set<string>();
  return products.filter((product) => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
}
