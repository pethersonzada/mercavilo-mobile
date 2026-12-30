# Credenciais, assinatura e publicação

GitHub Releases público; preservar o atualizador interno, package, canal e dados SQLite; só publicar depois do teste de instalação e atualização.

## Padrão de nomes

Use `MERCAVILO_<FINALIDADE>` em GitHub Actions, maiúsculas e sublinhados. Segredos de autenticação, keystore privado, senhas e chaves privadas ficam em Secrets. Certificados públicos SHA-256 e configurações não sensíveis ficam em Variables quando o contrato do workflow permitir. O nome da variável interna de processo (por exemplo, EXPO_PUBLIC_API_URL ou KEYSTORE_B64) não é renomeado por conveniência.

## Migração aditiva

| Referência legada | Referência canônica |
| --- | --- |
| `secrets.ANDROID_KEYSTORE_BASE64` | `secrets.MERCAVILO_ANDROID_KEYSTORE_BASE64` |
| `secrets.ANDROID_KEYSTORE_PASSWORD` | `secrets.MERCAVILO_ANDROID_KEYSTORE_PASSWORD` |
| `secrets.ANDROID_KEY_ALIAS` | `secrets.MERCAVILO_ANDROID_KEY_ALIAS` |
| `secrets.ANDROID_KEY_PASSWORD` | `secrets.MERCAVILO_ANDROID_KEY_PASSWORD` |
| `vars.ANDROID_CERT_SHA256` | `vars.MERCAVILO_ANDROID_CERT_SHA256` |
| `vars.RELEASE_API_URL` | `vars.MERCAVILO_RELEASE_API_URL` |

Durante a transição, o workflow seleciona a referência canônica não vazia e usa a legada como fallback. Cadastre os novos nomes no mesmo escopo da origem (repositório ou environment protegido); não mova secrets para um escopo mais amplo. Não remova nem revogue o nome antigo enquanto não houver backup testado e validação do fluxo novo. Nenhuma mudança no material criptográfico é necessária para renomear.

Referências ativas mantidas: `secrets.MERCAVILO_RELEASE_TOKEN`. Esta relação é a leitura do código revisado, não um inventário administrativo dos valores.

O token MERCAVILO_HISTORY_TOKEN permanece uma credencial do histórico, mesmo que um workflow histórico seja arquivado. Não revogar sem auditar dependências externas.

Nome do certificado público no cofre: `MERCAVILO_ANDROID_CERT_SHA256`. Conservar o pin e as verificações preexistentes.

## Backup e recuperação

Cofre local do proprietário: `Documents/Assinaturas/Mercavilo/mercavilo-mobile/`. Preservar o keystore original e seu alias, senha, certificado público, checksum e metadados de origem/escopo. Cifrar credenciais com o certificado de recuperação do proprietário; guardar a chave privada de recuperação e a senha separadamente. Não versionar ou imprimir valores; não executar exportação genérica de secrets; obter credenciais no provedor original ou cadastrar substitutas com menor privilégio quando não houver valor recuperável. Verificar a decifragem em ambiente independente antes de aposentar a credencial anterior. GitHub não disponibiliza valor plaintext das Actions secrets por API. Um inventário de nomes não é um backup dos valores.

## Publicação

Seguir o README, workflows ativos e gates do repositório. Não criar workflow de publicação alternativo sem justificativa, não usar artefato debug ou chave descartável como release, não contornar CI, pin, checksum, versionCode, aprovação ou restrição de canal. Registrar SHA aprovado, versão, código, certificado público, artefato, checks e destino. Nenhum token no histórico, no changelog, em issues ou logs.
