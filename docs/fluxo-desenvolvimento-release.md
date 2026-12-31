# Fluxo de desenvolvimento, triagem e publicação

Este guia complementa [Distribuição Android](android-release.md). Toda alteração relevante, inclusive correções pequenas, deve ter uma GitHub Issue rastreável.

## Triagem de issues

Use as labels existentes conforme o tipo e a prioridade:

- `P0`: bloqueio crítico, falha de segurança, perda ou corrupção de dados, indisponibilidade grave. Priorizar antes de funcionalidades.
- `P1`: bug ou melhoria importante sem gravidade P0; programar no ciclo de trabalho.
- `bug`: comportamento incorreto ou regressão comprovada.
- `enhancement`: funcionalidade ou melhoria de comportamento.
- `docs`: documentação, procedimentos e instruções.

Combine uma label de prioridade (`P0` ou `P1`) com a de tipo, quando aplicável. Não marque uma alteração como concluída somente porque um commit foi enviado.

Cada issue deve registrar: contexto, comportamento atual, comportamento esperado, reprodução ou evidência, escopo, critérios de aceitação e links para commits ou testes. Para bugs corrigidos antes da abertura, crie a issue retroativamente, referencie o commit e encerre com a evidência.

## Fluxo issue → alteração → testes → fechamento

1. Abra ou selecione a issue e delimite o escopo. Evite introduzir funcionalidades futuras sem autorização.
2. Inspecione o código e os testes existentes antes de editar. Prefira uma branch e pull request com referência à issue. Quando a alteração for feita diretamente na `main`, registre o commit na issue.
3. Escreva mensagens de commit claras, naturais e em português, descrevendo a mudança realizada.
4. Execute `npm ci`, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` e `npm run expo:check` conforme o escopo. Não substitua testes reais por mocks quando a aceitação exigir Android, SQLite ou HTTP.
5. Para mudanças nativas, acompanhe o workflow `Android nativo (APK)`: ele compila o APK, verifica bundle e arquiteturas e executa testes no emulador com PostgreSQL, NestJS, SQLite e navegação offline.
6. Registre links das execuções e resultados na issue. Feche somente depois que os critérios de aceitação forem comprovados. Se falhar, mantenha aberta e registre o diagnóstico.

Uma execução verde de um commit antigo não valida uma mudança posterior. Compare sempre o SHA da execução com o SHA que contém a correção.

## Versionamento Android

A tag de publicação segue `vMAJOR.MINOR.PATCH`, exatamente igual a `expo.version` em `app.json` e a `version` em `package.json` e `package-lock.json`. Incremente `expo.android.versionCode` a cada publicação; nunca reutilize o mesmo código para uma atualização distribuída.

Antes de criar a tag, confirme a consistência das versões, a aprovação dos testes, o endereço HTTPS de produção e a disponibilidade da assinatura oficial. Deixe o workflow criar a tag sobre o commit aprovado. Não mova ou reutilize tags publicadas.

O workflow manual `Publicar Android` é acionado na main com confirmação PUBLICAR, canal, nome, código e SHA aprovado; ele valida versão e HTTPS, compila, assina e verifica o APK e publica `mercavilo.apk` com `mercavilo.apk.sha256` no GitHub Releases. Push comum na `main` não publica release.

## Segredos e assinatura

Configure os seguintes **GitHub Actions secrets**, sem colocar valores no código, em issues ou nos logs:

- `MERCAVILO_ANDROID_KEYSTORE_BASE64`: conteúdo da keystore de distribuição codificado em Base64.
- `MERCAVILO_ANDROID_KEYSTORE_PASSWORD`: senha da keystore.
- `MERCAVILO_ANDROID_KEY_PASSWORD`: senha da chave.
- `MERCAVILO_ANDROID_KEY_ALIAS`: alias da chave.
- `MERCAVILO_RELEASE_TOKEN`: token usado pelo workflow de publicação, autenticado como `pethersonzada`.

Configure as seguintes **GitHub Actions variables**:

- `MERCAVILO_RELEASE_API_URL`: endereço HTTPS da API distribuída; a URL HTTPS precisa ser explicitamente configurada e verificada antes da publicação.
- `MERCAVILO_ANDROID_CERT_SHA256`: digest SHA-256 hexadecimal do certificado de assinatura, sem separadores. É um identificador público do certificado, não uma senha.

O workflow usa `apksigner verify --verbose --print-certs` e compara o digest obtido ao valor de `MERCAVILO_ANDROID_CERT_SHA256`. Ele também verifica o checksum SHA-256 do APK publicado. Faça backup seguro da keystore e das senhas fora do repositório: perder a chave pode impedir atualizações de instalações existentes.

Não confunda o APK de teste do workflow `Android nativo (APK)` com a versão assinada para distribuição. Assinaturas diferentes não permitem atualização direta de um APK sobre o outro sem desinstalação, com possível perda de dados locais.

## Falhas, rollback e publicação

Se o CI falhar, não inicie a publicação. Se uma release já publicada apresentar defeito, registre issue P0/P1 conforme o impacto, interrompa novas distribuições e prepare uma nova versão corrigida com `versionCode` maior. Não presuma que substituir um arquivo ou mover a tag fará downgrade seguro nos aparelhos instalados.

Antes de distribuir fora do ambiente de testes, valide o fluxo de instalação/atualização em aparelho físico, a persistência do SQLite e a conectividade HTTPS real. O CI com emulador não comprova compatibilidade com todas as versões e fabricantes de Android.

## Referências

- [Workflow de CI do Android](../.github/workflows/android-native.yml)
- [Workflow de publicação](../.github/workflows/android-release.yml)
- [Instruções de distribuição](android-release.md)

Para a migração de Secrets/Variables, consulte [o procedimento atualizado](credenciais-e-publicacao.md). Manter os valores e escopos originais; os nomes antigos permanecem fallback temporário.
