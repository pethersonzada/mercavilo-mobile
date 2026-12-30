# mercavilo-mobile

Aplicativo mobile do Mercavilo, desenvolvido para simplificar compras, organizar listas, comparar preços, controlar orçamentos e ajudar usuários a economizar no dia a dia. **Esta etapa implementa exclusivamente a base Expo, navegação e infraestrutura offline.**

## Stack

Node.js 22 LTS (npm 10+), Expo SDK 58 (linha estável), React 19.3, React Native 0.88, Expo Router, TypeScript strict e expo-sqlite. Nenhum backend externo é necessário para abrir as telas.

## Configuração

```bash
npm ci                   # instala pelo package-lock.json versionado
cp .env.example .env
npm start
```

O `package-lock.json` está versionado. Use `npm ci` em novas instalações e no CI. Execute `npm install` apenas ao modificar as dependências e revise o diff.

A URL da API é obrigatória para consultar o catálogo. O aplicativo não usa mais o endpoint legado do Render como padrão. Sem `EXPO_PUBLIC_API_URL`, listas locais e navegação continuam funcionando, e o painel de diagnóstico mostra `API: Não configurada`. O APK incorpora essa variável no momento da compilação: mudar `.env` depois de gerar o APK não altera seu endereço.

Configure `EXPO_PUBLIC_API_URL` com uma URL realmente acessível pelo dispositivo:

| Dispositivo                   | Exemplo de URL                                                   |
| ----------------------------- | ---------------------------------------------------------------- |
| Android Emulator oficial      | `http://10.0.2.2:3000`                                           |
| iOS Simulator                 | `http://127.0.0.1:3000`                                          |
| Aparelho físico na mesma rede | `http://192.168.1.10:3000` (substitua pelo IP LAN do computador) |

`localhost` no aparelho físico aponta para o próprio aparelho. No modo físico, configure o backend para escutar na interface LAN (por exemplo `HOST=0.0.0.0` exclusivamente na rede local de desenvolvimento) e permita o acesso à porta 3000 no firewall. A API HTTP local pode exigir permissão de tráfego em claro no Android/iOS conforme a plataforma e o cliente usado. **Nunca armazene segredos em variáveis `EXPO_PUBLIC_*`**, pois elas ficam no aplicativo.

Sem `.env` ou sem API, a navegação permanece disponível. Em **Início** e **Configurações**, o status será `Indisponível`, sem travar a interface. Reinicie o Metro depois de alterar o `.env`.

## Executar simultaneamente com o backend

Terminal 1, no repositório `mercavilo-backend`:

```bash
cp .env.example .env   # edite a senha local e DATABASE_URL
docker compose up -d
npm ci
npm run prisma:generate
npm run start:dev
```

Terminal 2, neste repositório:

```bash
cp .env.example .env   # configure EXPO_PUBLIC_API_URL para seu ambiente
npm ci
npm start
```

Escaneie o QR code com Expo Go compatível com SDK 58 ou use `npm run android` / `npm run ios` com emuladores configurados. O iOS Simulator exige macOS; Android Emulator exige Android SDK.

## Seções e arquitetura

- `app/(tabs)/`: cinco rotas: Início, Listas, Catálogo, Histórico e Configurações.
- `src/components/`: componentes comuns com acessibilidade e estilos consistentes.
- `src/theme/`: cores, fontes e espaçamentos.
- `src/config/`: URL e timeout para a API.
- `src/api/`: cliente HTTP tipado com timeout e tratamento de falhas.
- `src/database/`: abertura do SQLite, verificação `SELECT 1`, ponto de entrada para futuras migrations (nenhuma tabela criada).
- `src/features/connectivity/`: verificação independente do banco local e da API.
- `test/`: testes HTTP com mock, SQLite com mock e navegação em memória.

## Qualidade

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run expo:check
npx expo export --platform android --output-dir dist/export
```

Os testes Jest de SQLite e HTTP usam mocks e, isoladamente, não comprovam integração nativa. O workflow `Android nativo (APK)` complementa esses testes instalando o APK em um emulador Android, verificando SQLite nativo e comunicação HTTP com um servidor NestJS real, além de testar a navegação com a API desligada. A execução [51484249787](https://github.com/pethersonzada/mercavilo-mobile/actions/runs/51484249787) foi aprovada. A validação em aparelho físico permanece pendente.

## Problemas comuns

- **`Network request failed`:** verifique a URL da API, o firewall e se o backend está escutando no endereço acessível ao dispositivo.
- **Banco indisponível:** reinicie o aplicativo e inspecione logs do Expo; nenhum modelo ou tabela de negócio existe nesta etapa.
- **Versões Expo incompatíveis:** execute `npm run expo:check`, ajuste dependências conforme orientação do SDK 58 e gere novo lockfile.
- **Erro de instalação:** confira Node 22 LTS, registro npm e o lockfile. O workflow requer `npm ci`.
- **iOS indisponível:** o simulador iOS não executa nativamente em Windows/Linux.

## Aplicativo Android nativo: compilar e instalar

O aplicativo usa **React Native nativo**, Expo Router e SQLite local. O CI compila um **APK de teste com JavaScript incorporado**, sem depender do servidor Metro para abrir ou navegar. A aplicação mantém a mesma implementação React Native usada pelo Expo durante o desenvolvimento.

Pré-requisitos: Node.js 22, npm, Java 17, Android SDK, Gradle gerado pelo Expo, e `adb` para instalar no emulador/dispositivo.

```bash
npm ci
cp .env.example .env # configure EXPO_PUBLIC_API_URL antes da compilação
npx expo prebuild --platform android --no-install --non-interactive
cd android
./gradlew :app:assembleRelease --no-daemon --max-workers=2
cd ..
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

O APK de teste usa a chave de depuração gerada pelo template, apenas para validação. **Não utilize esse APK nem essa assinatura para distribuir uma versão de produção**. O workflow Android compila as arquiteturas `arm64-v8a`, `armeabi-v7a` e `x86_64`, verifica as bibliotecas correspondentes no APK e testa a instalação em emulador `x86_64`. A presença dessas arquiteturas não equivale à validação em aparelho físico. `EXPO_PUBLIC_API_URL` é embutida no aplicativo durante o build, portanto configure a URL adequada antes de compilar. Use `http://10.0.2.2:3000` no emulador Android e um IP da rede local para dispositivo físico. Nenhuma credencial deve ser armazenada em variáveis `EXPO_PUBLIC_*`.

O workflow `.github/workflows/android-native.yml` verifica a presença do bundle JavaScript e das três arquiteturas no APK e testa um servidor NestJS real. O teste automatizado `scripts/android-smoke.py` instala o APK, abre as cinco seções, verifica o SQLite nativo, consulta `/health`, desliga o backend e exige que a navegação continue funcionando. Os resultados e capturas de tela são publicados como artefatos temporários no GitHub Actions. Um teste somente com Jest/Metro não substitui essas evidências.

O código nativo `android/` é gerado pelo Expo Prebuild e permanece fora do Git. O aplicativo não armazena dados sensíveis nesta etapa; quando necessário em funcionalidades autorizadas, utilize armazenamento Android seguro como Expo SecureStore.

## Baixar o protótipo Android 0.1.7 offline

O workflow [APK offline para instalação](https://github.com/pethersonzada/mercavilo-mobile/actions/workflows/apk-offline.yml) gera um APK instalável para testes em aparelho físico, com SQLite e navegação local. Na aba **Actions**, abra a execução aprovada mais recente e baixe o artefato `mercavilo-v0.1.7-offline`; extraia o ZIP e instale `mercavilo-v0.1.7-offline.apk`. A soma SHA-256 acompanha o arquivo. O artefato expira após 30 dias.

O APK é compilado com `EXPO_PUBLIC_API_URL` vazia. Isso evita apontar o celular para `10.0.2.2` (endereço exclusivo do emulador) ou para a API antiga do Render. **O catálogo remoto e a sincronização dependem de uma futura compilação com endereço real da API.** Esta versão serve para validar as telas, listas e persistência offline. A instalação usa assinatura de teste do projeto; se o Android rejeitar atualização por assinatura diferente, preserve os dados necessários antes de desinstalar a versão anterior. A instalação em aparelho físico ainda precisa de homologação.

O workflow é acionado automaticamente quando `app.json` ou o próprio workflow muda na `main`, e pode ser executado manualmente. Ele apenas disponibiliza um artefato temporário: não cria GitHub Release, não faz deploy e não executa commits automáticos.

## Publicação Android e distribuição de testes

**Release oficial:** [Android Release](https://github.com/pethersonzada/mercavilo-mobile/actions/workflows/android-release.yml), acionado manualmente pela aba Actions. Selecione a branch `main`, informe `PUBLICAR`, escolha `experimental` ou `stable` e informe `version_name`, `version_code` e `approved_sha` (SHA completo da main aprovada). O canal padrão é experimental.

**Antes de executar:** aprove o commit na main, configure a versão e o código em `app.json` e a mesma versão em `package.json` e `package-lock.json`. O canal experimental usa `X.Y.Z-beta.N`; o estável usa `X.Y.Z`. O código deve superar todos os APKs oficiais já publicados. Confirme a URL HTTPS em `MERCAVILO_RELEASE_API_URL`, os segredos de assinatura, a variável `MERCAVILO_ANDROID_CERT_SHA256` e `MERCAVILO_RELEASE_TOKEN` pertencente a `pethersonzada`.

**Executar:** o workflow exige a confirmação, a identidade do proprietário e a CI nativa e geral aprovada no mesmo commit; verifica os parâmetros, o versionCode histórico, a assinatura, o pacote e o checksum do APK antes de publicar uma tag inédita. A versão experimental é uma pré-release pública e não é oferecida aos usuários do atualizador estável. O canal estável mantém o mecanismo de atualização pelo app. Não criar tags manualmente para disparar publicação.

**APK offline de teste:** [APK offline](https://github.com/pethersonzada/mercavilo-mobile/actions/workflows/apk-offline.yml) produz artefato temporário, não uma release. Ele pode usar assinatura diferente; não tratar como atualização compatível da instalação oficial.

**Falha/recuperação:** não reutilizar tags publicadas, não substituir certificados nem reescrever histórico. Se a publicação falhar, diagnosticar os logs e o estado remoto antes de qualquer reexecução. Se já existir tag, o workflow recusa reutilizá-la. Corrigir por PR e publicar uma versão nova quando necessário. Não há rollback automático em aparelhos.

**Política comum:** PRs para mudanças de workflow, secrets nunca nos logs, commits sem bots, autoria e committer conferidos como `pethersonzada`, e nenhuma publicação como efeito colateral de testes.

### Cofre de assinatura e recuperação

Preservar separadamente o keystore, alias, senhas, certificado SHA-256 e a evidência de compatibilidade com o APK anterior. A chave definitiva foi provisionada pelo proprietário no Windows; o procedimento de rotação da versão antiga deve ser homologado antes de publicar. O backup DPAPI local é vinculado à conta/máquina Windows e não substitui um backup portátil cifrado com senha independente. Nunca regenerar a chave para uma atualização comum. O `MERCAVILO_RELEASE_TOKEN` precisa pertencer ao proprietário e ser recuperável por reemissão controlada; o token histórico de manutenção não é necessário para publicar APKs. Variáveis de configuração não devem conter credenciais privadas.

Comando de publicação real após CI nativa e geral aprovadas: `gh workflow run android-release.yml --ref main -f confirmation=PUBLICAR -f channel=stable -f version_name=<versao> -f version_code=<codigo> -f approved_sha=<sha-completo>`. Não usar o canal estável como teste. Testar a instalação e atualização interna em aparelho antes de declarar compatibilidade. Workflows pontuais de ajuste de dependências e diagnóstico Worklets ficam arquivados em `docs/ci-historico/`; não reexecutar publicadores históricos de dependências.

## Credenciais e continuidade de publicação

Consulte [o procedimento de credenciais e recuperação](docs/credenciais-e-publicacao.md) e [AGENTS.md](AGENTS.md) antes de publicar ou migrar nomes de Secrets/Variables. Referências legadas permanecem compatíveis durante a transição. Nenhuma troca de chave ou remoção de credenciais faz parte da padronização de nomes.
