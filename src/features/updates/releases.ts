const repository = 'pethersonzada/mercavilo-mobile';
const releaseBase = 'https://github.com/' + repository + '/releases/download/';

export type Release = { version: string; apkUrl: string };

function parseVersion(value: string): number[] {
  if (!/^v?\d+\.\d+\.\d+$/.test(value)) throw new Error('Versão inválida.');
  const parts = value.replace(/^v/, '').split('.').map(Number);
  if (!parts.every(Number.isSafeInteger)) throw new Error('Versão inválida.');
  return parts;
}

export function isNewerVersion(candidate: string, installed: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(installed);
  for (let i = 0; i < 3; i++) {
    const candidatePart = a[i] ?? 0;
    const installedPart = b[i] ?? 0;
    if (candidatePart !== installedPart) return candidatePart > installedPart;
  }
  return false;
}

export function parseRelease(body: unknown, installed: string): Release | null {
  if (typeof body !== 'object' || body === null) throw new Error('Release inválida.');
  const data = body as Record<string, unknown>;
  if (data.draft === true || data.prerelease === true) return null;
  if (typeof data.tag_name !== 'string' || !Array.isArray(data.assets)) {
    throw new Error('Release inválida.');
  }
  if (!/^v\d+\.\d+\.\d+$/.test(data.tag_name)) throw new Error('Tag inválida.');
  if (!isNewerVersion(data.tag_name, installed)) return null;
  const apkUrl = releaseBase + data.tag_name + '/mercavilo.apk';
  const checksumUrl = apkUrl + '.sha256';
  const hasAsset = (name: string, url: string) =>
    data.assets instanceof Array &&
    data.assets.some(
      (asset: unknown) =>
        typeof asset === 'object' &&
        asset !== null &&
        'name' in asset &&
        asset.name === name &&
        'browser_download_url' in asset &&
        asset.browser_download_url === url,
    );
  if (!hasAsset('mercavilo.apk', apkUrl) || !hasAsset('mercavilo.apk.sha256', checksumUrl)) {
    throw new Error('Arquivos da release incompletos.');
  }
  return { version: data.tag_name.slice(1), apkUrl };
}

export async function checkRelease(installed: string): Promise<Release | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(
      'https://api.github.com/repos/' + repository + '/releases/latest',
      {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      },
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('GitHub indisponível.');
    return parseRelease(await response.json(), installed);
  } finally {
    clearTimeout(timer);
  }
}
