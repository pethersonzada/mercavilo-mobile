// Expo substitui variáveis EXPO_PUBLIC_ em tempo de compilação.
const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'https://mercavilo-api.onrender.com')
  .trim()
  .replace(/\/+$/, '');

export const environment = {
  apiUrl,
  timeoutMs: apiUrl === 'https://mercavilo-api.onrender.com' ? 90000 : 5000,
} as const;

export function isApiUrlValid(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash
    );
  } catch {
    return false;
  }
}

export function getApiAddressLabel(url: string): string {
  if (!url) return 'Não configurada';
  if (!isApiUrlValid(url)) return 'Inválida';
  return new URL(url).host;
}
