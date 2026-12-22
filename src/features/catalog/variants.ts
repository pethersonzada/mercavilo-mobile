import type { CatalogProduct } from './api';

export const variantAliases: Record<string, string[]> = {
  'Torrado e moído': ['torrado', 'moido', 'po de cafe'],
  'Em grãos': ['graos', 'grao'],
  'Sem lactose': ['sem lactose', 'zero lactose', 's/lactose'],
  'Zero açúcar': ['zero acucar', 'sem acucar', 's/acucar'],
  Cápsulas: ['capsula', 'capsulas'],
  Cola: ['cola', 'coca', 'pepsi'],
  Guaraná: ['guarana'],
  Laranja: ['laranja'],
  Uva: ['uva'],
  Limão: ['limao', 'limonada', 'sprite'],
  'Com guaraná': ['guarana'],
};

export function normalizeVariant(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

export function matchesVariant(
  product: CatalogProduct,
  selectedType: string | null,
  availableTypes: string[],
): boolean {
  if (!selectedType) return true;
  const name = normalizeVariant(product.name);
  const matches = (type: string) =>
    (variantAliases[type] ?? [type]).some((alias) => name.includes(normalizeVariant(alias)));
  if (selectedType === 'Outros')
    return !availableTypes.filter((type) => type !== 'Outros').some(matches);
  return matches(selectedType);
}
