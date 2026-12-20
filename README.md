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

Testes SQLite com mock **não comprovam** funcionamento em Android/iOS: a verificação real acontece no dispositivo durante a inicialização do app, e precisa ser observada manualmente. Testes HTTP com mock não comprovam integração real com o NestJS; consulte o estado do backend no aplicativo após iniciá-lo.

## Problemas comuns

- **`Network request failed`:** verifique a URL da API, o firewall e se o backend está escutando no endereço acessível ao dispositivo.
- **Banco indisponível:** reinicie o aplicativo e inspecione logs do Expo; nenhum modelo ou tabela de negócio existe nesta etapa.
- **Versões Expo incompatíveis:** execute `npm run expo:check`, ajuste dependências conforme orientação do SDK 58 e gere novo lockfile.
- **Erro de instalação:** confira Node 22 LTS, registro npm e o lockfile. O workflow requer `npm ci`.
- **iOS indisponível:** o simulador iOS não executa nativamente em Windows/Linux.

## Aplicativo Android nativo: compilar e instalar

O projeto usa **React Native e módulos Android nativos**, com navegação Expo Router e SQLite por `expo-sqlite`. Não existe interface WebView ou site empacotado. A execução Android gera o código Kotlin/Java de infraestrutura automaticamente com Expo Prebuild, sem reescrever a interface em outra linguagem.

**Pré-requisitos adicionais:** Android SDK, JDK 17, Android Emulator ou dispositivo com depuração USB e `adb` no PATH. É possível construir um APK de desenvolvimento sem EAS remoto:

```bash
npm ci
npx expo prebuild --platform android --no-install --non-interactive
cd android
./gradlew :app:assembleDebug --no-daemon --max-workers=2
cd ..
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8081 tcp:8081
npm start -- --localhost --port 8081
```

O APK produzido pelo CI usa apenas a ABI **x86_64** para teste no emulador. Para compilar um APK local compatível com outras arquiteturas, execute o comando Gradle acima sem `-PreactNativeArchitectures`.

O APK **debug** precisa do servidor Metro acessível pela porta 8081 para carregar o JavaScript. Em uma máquina Linux/Windows com Android Emulator, `10.0.2.2` é o endereço do host visto pelo emulador. Para testar `GET /health`, configure `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000` no `.env`, inicie o NestJS local e reinstale/reinicie o aplicativo conforme necessário. Se não houver conexão, a navegação deve continuar funcionando e o status será exibido como indisponível.

O workflow `.github/workflows/android-native.yml` prepara o Android, monta um APK via Gradle, publica o APK como artefato temporário e executa `scripts/android-smoke.py` no emulador. O teste do emulador só é considerado aprovado se ele instalar e abrir o APK, navegar pelas cinco abas, mostrar `Banco no aparelho: Disponível` após a consulta SQLite nativa e `Backend local: Disponível` após consultar um NestJS real. A exportação do Metro não equivale a essas verificações.

O código nativo `android/` é gerado pelo Prebuild e não é versionado; o `.gitignore` impede que ele seja enviado por acidente. Nunca inclua dados secretos em `EXPO_PUBLIC_*`. Esta etapa não armazena dados sensíveis; quando houver necessidade aprovada, utilize um armazenamento nativo seguro como Expo SecureStore.
