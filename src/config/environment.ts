// Expo substitui variáveis EXPO_PUBLIC_ em tempo de compilação.
const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

export const environment = {
  apiUrl,
  timeoutMs: 5000,
} as const;

export function isApiUrlValid(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}
