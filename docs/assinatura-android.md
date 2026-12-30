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
exclusiva e executa duas atualizações reais no emulador via instalador ADB,
checando itens criados pela interface. O APK sucessor é restrito ao runner e
não publicado. Esses testes não comprovam o download pelo atualizador interno;
o gate de publicação permanece fechado até a homologação ponta a ponta
registrada na issue #61. Não configurar `ANDROID_UPDATER_E2E_SHA` sem evidência
real para o commit. O fingerprint antigo continua sendo exclusivamente um
ancestral da linhagem; a permissão de rollback e permissões de assinatura
antigas são revogadas. A chave definitiva precisa permanecer fixa.
