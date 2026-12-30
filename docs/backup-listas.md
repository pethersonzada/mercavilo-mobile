# Backup de listas: implementação incremental

A issue #64 prepara a migração de assinatura Android sem perder as listas locais.

O formato JSON `mercavilo-shopping-backup`, versão 1, contém listas e itens, incluindo nomes, vínculos de catálogo, quantidades, unidades, marcações e posições. `createShoppingBackup()` consulta o SQLite sem escrever dados e valida a estrutura antes de retorná-la.

**Ainda não existe botão de exportação ou importação no aplicativo.** O JSON permanece em memória; não é um backup persistido. Não desinstale a versão 0.1.6 nem troque a assinatura com base nesta etapa.

Próximas etapas obrigatórias: compartilhar/salvar arquivo via API de arquivos do Expo, validar o arquivo antes de restaurar, exibir prévia e confirmação, restaurar em transação exclusiva com rollback, testar em dispositivo e documentar migração segura. Nenhum token deve entrar no backup.
