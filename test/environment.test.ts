import { isApiUrlValid } from '../src/config/environment';

describe('configuração local', () => {
  it('aceita URLs HTTP e HTTPS válidas', () => {
    expect(isApiUrlValid('http://10.0.2.2:3000')).toBe(true);
    expect(isApiUrlValid('https://example.test')).toBe(true);
  });

  it('rejeita ausência de URL e protocolos inadequados', () => {
    expect(isApiUrlValid('')).toBe(false);
    expect(isApiUrlValid('file:///etc/passwd')).toBe(false);
  });
});
