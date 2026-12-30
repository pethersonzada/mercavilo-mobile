import { isNewerVersion, parseRelease } from './releases';

const base =
  'https://github.com/pethersonzada/mercavilo-mobile/releases/download/v0.1.7/mercavilo.apk';
const release = {
  tag_name: 'v0.1.7',
  draft: false,
  prerelease: false,
  assets: [
    { name: 'mercavilo.apk', browser_download_url: base },
    { name: 'mercavilo.apk.sha256', browser_download_url: base + '.sha256' },
  ],
};

test('apresenta 0.1.7 à versão 0.1.6 somente com os dois artefatos esperados', () => {
  expect(parseRelease(release, '0.1.6')).toEqual({ version: '0.1.7', apkUrl: base });
  expect(parseRelease(release, '0.1.7')).toBeNull();
  expect(parseRelease(release, '0.1.8')).toBeNull();
});

test('não troca a origem do APK nem aceita checksum ausente', () => {
  expect(() => parseRelease({ ...release, assets: release.assets.slice(0, 1) }, '0.1.6')).toThrow(
    'Arquivos da release incompletos',
  );
  const altered = release.assets.map((asset) => ({
    ...asset,
    browser_download_url: asset.browser_download_url.replace('https:', 'http:'),
  }));
  expect(() => parseRelease({ ...release, assets: altered }, '0.1.6')).toThrow(
    'Arquivos da release incompletos',
  );
});

test('ignora rascunhos e versões experimentais no canal estável', () => {
  expect(parseRelease({ ...release, draft: true }, '0.1.6')).toBeNull();
  expect(parseRelease({ ...release, prerelease: true }, '0.1.6')).toBeNull();
});

test('compara componentes numéricos e beta antes da versão estável', () => {
  expect(isNewerVersion('0.1.10', '0.1.9')).toBe(true);
  expect(isNewerVersion('0.1.7', '0.1.7-beta.12')).toBe(true);
  expect(isNewerVersion('0.1.7-beta.2', '0.1.7-beta.10')).toBe(false);
});
