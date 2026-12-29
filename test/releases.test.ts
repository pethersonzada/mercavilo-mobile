import { isNewerVersion, parseRelease } from '../src/features/updates/releases';

describe('canal de atualizações', () => {
  it('compara versões numericamente', () => {
    expect(isNewerVersion('v0.10.0', '0.9.0')).toBe(true);
    expect(isNewerVersion('v0.1.0', '0.1.0')).toBe(false);
    expect(isNewerVersion('v0.0.9', '0.1.0')).toBe(false);
  });

  it('compara cada componente sem confundir ordem lexicográfica', () => {
    expect(isNewerVersion('v2.0.0', '1.99.99')).toBe(true);
    expect(isNewerVersion('v1.2.10', '1.2.9')).toBe(true);
    expect(isNewerVersion('v1.2.9', '1.2.10')).toBe(false);
    expect(isNewerVersion('v1.2.3', '1.2.3')).toBe(false);
  });

  it('oferece a versão estável aos usuários da beta sem expor betas pelo atualizador', () => {
    expect(isNewerVersion('0.2.0', '0.2.0-beta.4')).toBe(true);
    expect(isNewerVersion('0.2.0-beta.10', '0.2.0-beta.9')).toBe(true);
    expect(isNewerVersion('0.2.0-beta.4', '0.2.0')).toBe(false);
  });

  it('rejeita versões inválidas', () => {
    expect(() => isNewerVersion('v1.0.0-beta', '0.1.0')).toThrow();
    expect(() => isNewerVersion('1.0', '0.1.0')).toThrow();
    expect(() => isNewerVersion('1.0.0', '0.1.0.0')).toThrow();
    expect(() => isNewerVersion('9007199254740992.0.0', '0.1.0')).toThrow();
  });

  it('aceita somente os arquivos oficiais da release', () => {
    const url = 'https://github.com/pethersonzada/mercavilo-mobile/releases/download/v0.2.0/';
    const body = {
      tag_name: 'v0.2.0',
      draft: false,
      prerelease: false,
      assets: [
        { name: 'mercavilo.apk', browser_download_url: url + 'mercavilo.apk' },
        { name: 'mercavilo.apk.sha256', browser_download_url: url + 'mercavilo.apk.sha256' },
      ],
    };
    expect(parseRelease(body, '0.1.0')).toEqual({
      version: '0.2.0',
      apkUrl: url + 'mercavilo.apk',
    });
    expect(parseRelease(body, '0.2.0')).toBeNull();
    expect(parseRelease({ ...body, prerelease: true }, '0.1.0')).toBeNull();
    expect(() => parseRelease({ ...body, assets: [] }, '0.1.0')).toThrow();
    expect(parseRelease({ ...body, draft: true }, '0.1.0')).toBeNull();
    expect(() => parseRelease({ ...body, tag_name: 'v0.2.0-beta' }, '0.1.0')).toThrow();
    expect(() => parseRelease({ ...body, assets: [body.assets[0]] }, '0.1.0')).toThrow();
    expect(() =>
      parseRelease(
        {
          ...body,
          assets: [
            { ...body.assets[0], browser_download_url: 'https://example.com/mercavilo.apk' },
            body.assets[1],
          ],
        },
        '0.1.0',
      ),
    ).toThrow();
  });
});
