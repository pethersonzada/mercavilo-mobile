# Backup de listas

A issue #64 prepara a migração de assinatura Android sem perder as listas locais.

O formato JSON `mercavilo-shopping-backup`, versão 1, contém listas e itens, incluindo nomes, vínculos de catálogo, quantidades, unidades, marcações e posições. A exportação consulta o SQLite em uma transação exclusiva e limita o resultado aos campos autorizados.

## Recuperação manual

O painel em Ajustes permite compartilhar o JSON pelo Android e importar o conteúdo por colagem. Não depende de conexão com o backend.

1. Compartilhe o backup em texto.
2. Guarde o JSON completo em um destino externo ao aplicativo.
3. Confira se a cópia pode ser aberta e recuperada integralmente.
4. Na instalação de teste, cole o JSON em Ajustes e valide o backup.
5. Confira a quantidade de listas e itens e confirme a restauração.
6. Compare nomes, quantidades, unidades, marcações, vínculos e ordem dos itens.

A restauração usa uma transação exclusiva e recusa bancos com dados locais existentes, inclusive uma lista padrão com planejamento definido. Não existe substituição silenciosa.

## Limitações e homologação

O compartilhamento em texto depende dos limites do aplicativo de destino. Ainda não há seletor ou gravação direta de arquivo JSON. Os testes com mocks não comprovam rollback no SQLite real.

Antes de migrar a assinatura, é obrigatório validar:

- CI completo e compilação Android.
- Exportação e recuperação em dispositivo com dados representativos.
- Listas múltiplas, itens repetidos, Unicode e importação repetida.
- Rejeição de JSON inválido e versão incompatível.
- Rollback após falha de gravação em SQLite real.
- Disponibilidade de uma cópia externa íntegra e recuperável.

**Não desinstale a versão 0.1.6 nem publique a versão 0.1.7 com base apenas nesta implementação.** A migração de assinatura permanece condicionada à issue #61 e à homologação da recuperação.
