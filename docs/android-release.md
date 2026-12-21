# Distribuição Android

A publicação é acionada por tags vMAJOR.MINOR.PATCH. Antes de publicar, configure os secrets ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_PASSWORD e ANDROID_KEY_ALIAS; configure as variáveis RELEASE_API_URL (HTTPS) e ANDROID_CERT_SHA256 (digest hexadecimal sem separadores do certificado de assinatura). Guarde a keystore e suas senhas em backup seguro fora do repositório. Nunca use a chave de debug para distribuição.

Atualize expo.version em app.json e version em package.json e package-lock.json, incremente android.versionCode a cada versão, valide o CI e crie a tag correspondente. O workflow publica mercavilo.apk e mercavilo.apk.sha256. Não reutilize tags nem códigos de versão. APKs de teste assinados com chave de debug não podem ser atualizados pela chave de distribuição. A instalação inicial da versão oficial deve ser planejada para evitar perda de dados.

O workflow exige uma API HTTPS configurada. A verificação e instalação de atualizações dentro do aplicativo serão implementadas separadamente. Nenhuma release é publicada por pushes comuns na main.

A URL padrão de distribuição é `https://mercavilo-api.onrender.com`. A variável `RELEASE_API_URL` pode sobrescrevê-la. O ambiente local continua configurável separadamente.
