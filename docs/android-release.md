# Distribuição Android

A publicação é acionada por tags vMAJOR.MINOR.PATCH. Antes de publicar, configure os secrets ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_PASSWORD e ANDROID_KEY_ALIAS; configure as variáveis RELEASE_API_URL (HTTPS) e ANDROID_CERT_SHA256 (digest hexadecimal sem separadores do certificado de assinatura). Guarde a keystore e suas senhas em backup seguro fora do repositório. Nunca use a chave de debug para distribuição.

Atualize expo.version em app.json e version em package.json e package-lock.json, incremente android.versionCode a cada versão, valide o CI e crie a tag correspondente. O workflow publica mercavilo.apk e mercavilo.apk.sha256. Não reutilize tags nem códigos de versão. APKs de teste assinados com chave de debug não podem ser atualizados pela chave de distribuição. A instalação inicial da versão oficial deve ser planejada para evitar perda de dados.

O workflow exige uma API HTTPS configurada. A verificação e instalação de atualizações dentro do aplicativo serão implementadas separadamente. Nenhuma release é publicada por pushes comuns na main.

A URL padrão de distribuição é `https://mercavilo-api.onrender.com`. A variável `RELEASE_API_URL` pode sobrescrevê-la. O ambiente local continua configurável separadamente.


## APK temporário para teste em celular físico

O workflow [APK de teste para celular físico](https://github.com/pethersonzada/mercavilo-mobile/actions/workflows/android-teste-fisico.yml) é **manual** e independente da publicação oficial. Ele não cria tags, releases ou commits. A issue de acompanhamento é [#26](https://github.com/pethersonzada/mercavilo-mobile/issues/26).

1. Inicie o backend NestJS de desenvolvimento com banco de teste e exponha-o por um endpoint **HTTPS acessível pela internet ou pelo celular** (por exemplo, um túnel HTTPS de desenvolvimento). Evite expor dados reais. Uma URL HTTP da LAN e `10.0.2.2` não são aceitas por esse workflow.
2. No GitHub, abra **Actions > APK de teste para celular físico > Run workflow**. Informe em `api_url` a URL base HTTPS, sem credenciais, parâmetros ou fragmentos. Não informe segredos: `EXPO_PUBLIC_API_URL` é incorporada ao APK.
3. O workflow valida a URL e executa `GET /health` com timeout de 10 segundos. Exige resposta HTTP de sucesso e JSON com `status: "ok"`. Em seguida compila o APK para `arm64-v8a`, `armeabi-v7a` e `x86_64`.
4. Baixe o artefato **mercavilo-apk-teste-fisico** na execução do workflow (retenção de 3 dias). Extraia o ZIP e instale o APK no dispositivo com depuração USB habilitada: `adb install -r app-release.apk`. Se a assinatura for diferente da versão já instalada, não desinstale sem avaliar os dados locais que seriam perdidos.
5. Abra **Início** e **Configurações**, confirme o estado da API e do SQLite, navegue pelas cinco abas e teste a abertura do aplicativo após desconectar a rede. Registre modelo do aparelho, versão do Android, resultado de `GET /health`, capturas ou logs e número da execução na issue #26.

A verificação `/health` ocorre no runner do GitHub, **não no aparelho**. Ela comprova que a URL respondeu naquele momento, não que o celular conseguirá alcançá-la depois. Túnel HTTPS precisa continuar ativo durante o teste. Este APK usa assinatura de desenvolvimento e **não deve ser publicado como release de produção**. A validação física continua pendente até que existam evidências reais de instalação e uso.
