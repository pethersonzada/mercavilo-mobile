const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
  withGradleProperties,
} = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

module.exports = function withUpdater(config) {
  // A migração criptográfica é homologada apenas em Android 13 ou superior.
  config = withGradleProperties(config, (config) => {
    config.modResults = config.modResults.filter(
      (item) => item.type !== 'property' || item.key !== 'android.minSdkVersion',
    );
    config.modResults.push({ type: 'property', key: 'android.minSdkVersion', value: '33' });
    return config;
  });
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    // AndroidX injeta uma permissão própria cujo nome coincide com o da 0.1.6.
    // Durante a rotação de certificado o PackageManager considera o dono antigo
    // distinto e rejeita a nova instalação com INSTALL_FAILED_DUPLICATE_PERMISSION.
    // Remover apenas a declaração herdada evita reivindicar a permissão antiga.
    // Não conceder ao certificado antigo a capacidade de autorizar permissões novas.
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const declarations = (manifest.permission ??= []);
    const receiverPermission =
      'br.com.mercavilo.mobile.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION';
    if (!declarations.some((p) => p.$['android:name'] === receiverPermission)) {
      declarations.push({
        $: { 'android:name': receiverPermission, 'tools:node': 'remove' },
      });
    }
    const permissions = (manifest['uses-permission'] ??= []);
    if (
      !permissions.some(
        (p) => p.$['android:name'] === 'android.permission.REQUEST_INSTALL_PACKAGES',
      )
    ) {
      permissions.push({ $: { 'android:name': 'android.permission.REQUEST_INSTALL_PACKAGES' } });
    }
    const app = manifest.application[0];
    // A API local usa HTTP no emulador; o manifesto precisa autorizar cleartext.
    app.$['android:usesCleartextTraffic'] = 'true';
    const providers = (app.provider ??= []);
    if (!providers.some((p) => p.$['android:authorities'] === 'br.com.mercavilo.mobile.updates')) {
      providers.push({
        $: {
          'android:name': 'androidx.core.content.FileProvider',
          'android:authorities': 'br.com.mercavilo.mobile.updates',
          'android:exported': 'false',
          'android:grantUriPermissions': 'true',
        },
        'meta-data': [
          {
            $: {
              'android:name': 'android.support.FILE_PROVIDER_PATHS',
              'android:resource': '@xml/mercavilo_update_paths',
            },
          },
        ],
      });
    }
    return config;
  });
  config = withMainApplication(config, (config) => {
    const source = config.modResults.contents;
    if (!source.includes('add(MercaviloUpdatePackage())')) {
      const marker = 'PackageList(this).packages.apply {';
      if (!source.includes(marker)) throw new Error('MainApplication incompatível com o updater');
      config.modResults.contents = source.replace(
        marker,
        marker + '\n              add(MercaviloUpdatePackage())',
      );
    }
    return config;
  });
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const main = path.join(config.modRequest.platformProjectRoot, 'app/src/main');
      const dest = path.join(main, 'java/br/com/mercavilo/mobile');
      fs.mkdirSync(dest, { recursive: true });
      fs.copyFileSync(
        path.join(__dirname, 'MercaviloUpdatePackage.kt'),
        path.join(dest, 'MercaviloUpdatePackage.kt'),
      );
      const xml = path.join(main, 'res/xml');
      fs.mkdirSync(xml, { recursive: true });
      fs.writeFileSync(
        path.join(xml, 'mercavilo_update_paths.xml'),
        '<paths xmlns:android="http://schemas.android.com/apk/res/android"><cache-path name="updates" path="updates/" /></paths>',
      );
      return config;
    },
  ]);
};
