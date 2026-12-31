# Migração da assinatura Android (#61 e #64)

O APK 0.1.6 é assinado pela chave pública de desenvolvimento do template Expo, certificado
`fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`. A versão 0.1.7
propõe rotação v3 para uma chave exclusiva, mantendo o package Android. O APK de
produção não é assinado diretamente pela chave antiga. A migração exige Android
13 ou superior (minSdk 33), para excluir versões nas quais a rotação não é
homologada. Dispositivos anteriores precisam de tratamento separado.

## Provisionamento único

Na máquina privada do proprietário, com Java, GitHub CLI, OpenSSL e age instalados,
autentique o GitHub CLI como pethersonzada e execute
`bash scripts/configurar-assinatura-android.sh /caminho/seguro/mercavilo.tar.age`.
O script recusa secrets preexistentes, cria uma chave RSA exclusiva, testa a
cópia cifrada antes de configurar Actions e fixa o SHA-256 público. Guarde a
cópia cifrada em dois locais protegidos e sua senha separadamente. Nunca envie
esse arquivo ou a senha a commits, logs ou conversas. Se a configuração falhar
parcialmente, recuperar a mesma chave do backup, nunca criar outra.

## Homologação

CI usa uma chave descartável e a versão 0.1.6 oficial; release usa a chave
exclusiva. O teste API 35 instala a versão nova sobre a antiga e confere os
itens SQLite. Em API 33, um servidor HTTPS isolado reproduz as rotas do GitHub
apenas no emulador; os APKs exatos usam seu atualizador interno, incluindo
consulta, redirecionamento, checksum, permissão e confirmação do instalador.
Também é exercitada a rejeição de checksum incorreto. O teste não usa
`adb install -r` para as duas atualizações internas. O APK sucessor assinado
com a chave real fica restrito ao runner e nunca é publicado. A publicação
estável depende da aprovação dessa homologação. O teste controlado não garante
disponibilidade futura do GitHub; o workflow verifica novamente os bytes
publicados. O fingerprint antigo é exclusivamente um ancestral da linhagem;
a permissão de rollback e permissões de assinatura antigas são revogadas.
A chave definitiva precisa permanecer fixa.

## Critérios para liberar a versão 0.1.7

A integração de código na `main` não autoriza publicação. Antes da release,
exigir: CI JavaScript aprovado; build Android e teste de inicialização aprovados;
instalação 0.1.6 → 0.1.7 sem desinstalar; itens comprados e pendentes íntegros;
segundo upgrade e rejeição de checksum incorreto pelo atualizador interno;
chave privada exclusiva provisionada, com backup cifrado recuperável e certificado
conferido; APK publicado com SHA-256 verificável. Se qualquer etapa falhar,
interromper a publicação e registrar evidências na issue #61.

Nunca gerar uma segunda chave por conveniência após distribuir a primeira release
com a chave exclusiva. Se a chave privada se perder, bloquear novas publicações
até recuperar o backup ou definir um procedimento de migração explicitamente aprovado.
