import { ApiError, getBackendHealth } from '../src/api/client';

describe('consulta HTTP do backend', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('aceita o JSON esperado', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'ok' }) });
    await expect(getBackendHealth('http://127.0.0.1:3000')).resolves.toEqual({ status: 'ok' });
    expect(global.fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:3000/health',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('informa indisponibilidade sem depender de backend real', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
    await expect(getBackendHealth('http://10.0.2.2:3000')).rejects.toMatchObject({ code: 'rede' });
  });

  it('falha de forma controlada sem URL', async () => {
    await expect(getBackendHealth('')).rejects.toEqual(
      expect.objectContaining({ code: 'nao_configurada' }),
    );
  });

  it('converte erro HTTP em erro tipado', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
    await expect(getBackendHealth('http://127.0.0.1:3000')).rejects.toMatchObject({ code: 'http' });
  });

  it('rejeita respostas sem JSON válido', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('invalid');
      },
    });
    await expect(getBackendHealth('http://127.0.0.1:3000')).rejects.toMatchObject({
      code: 'resposta_invalida',
    });
  });

  it('rejeita respostas com conteúdo inesperado', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'unknown' }) });
    await expect(getBackendHealth('http://127.0.0.1:3000')).rejects.toBeInstanceOf(ApiError);
  });
});
