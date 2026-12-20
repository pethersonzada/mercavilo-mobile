import { environment, isApiUrlValid } from '../config/environment';

export type HealthResponse = { status: 'ok' };
export type ApiErrorCode =
  'nao_configurada' | 'tempo_esgotado' | 'rede' | 'http' | 'resposta_invalida';

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function getBackendHealth(
  baseUrl: string = environment.apiUrl,
  timeoutMs: number = environment.timeoutMs,
): Promise<HealthResponse> {
  if (!isApiUrlValid(baseUrl)) {
    throw new ApiError('nao_configurada', 'Configure EXPO_PUBLIC_API_URL para consultar a API.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ApiError('http', `A API respondeu HTTP ${response.status}.`);
    }
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ApiError('resposta_invalida', 'A API não retornou JSON válido.');
    }
    if (typeof body !== 'object' || body === null || !('status' in body) || body.status !== 'ok') {
      throw new ApiError('resposta_invalida', 'A API respondeu com um formato inesperado.');
    }
    return { status: 'ok' };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      throw new ApiError('tempo_esgotado', 'Tempo esgotado ao consultar o backend.');
    }
    throw new ApiError('rede', 'Não foi possível alcançar o backend local.');
  } finally {
    clearTimeout(timer);
  }
}
