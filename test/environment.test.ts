import { environment, getApiAddressLabel, isApiUrlValid } from '../src/config/environment';

describe('configuração local', () => {
  it('não usa a API legada quando falta configuração', () => {
    expect(environment.apiUrl).not.toBe('https://mercavilo-api.onrender.com');
  });
  it('aceita URLs HTTP e HTTPS válidas', () => {
    expect(isApiUrlValid('http://10.0.2.2:3000')).toBe(true);
    expect(isApiUrlValid('https://example.test')).toBe(true);
  });

  it('rejeita ausência de URL e protocolos inadequados', () => {
    expect(isApiUrlValid('')).toBe(false);
    expect(isApiUrlValid('file:///etc/passwd')).toBe(false);
  });

  it('impede credenciais e parâmetros sensíveis na URL da API', () => {
    expect(isApiUrlValid('http://usuario:senha@10.0.2.2:3000')).toBe(false);
    expect(isApiUrlValid('https://example.test?token=segredo')).toBe(false);
    expect(isApiUrlValid('https://example.test/#chave')).toBe(false);
  });
  it('não mostra credenciais no painel de configuração', () => {
    expect(getApiAddressLabel('http://usuario:senha@10.0.2.2:3000')).toBe('Inválida');
    expect(getApiAddressLabel('http://10.0.2.2:3000')).toBe('10.0.2.2:3000');
    expect(getApiAddressLabel('')).toBe('Não configurada');
  });
});
