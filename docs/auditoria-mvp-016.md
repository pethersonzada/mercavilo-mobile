# Auditoria do MVP 0.1.6

## Fonte de verdade e segurança

- Tag distribuída: `v0.1.6`, commit `08ec6a39a6566722c92f150683c76006bc7269f6`.
- Branch de trabalho: `integracao/mvp-016`, criada a partir dessa tag, sem reset ou reescrita de histórico.
- `main` atual: possui telas de Catálogo e Listas em preparação, diferentes da versão distribuída.
- Comparação GitHub `v0.1.6...main`: histórico divergente, com 35 commits exclusivos da main e 175 da versão distribuída no momento da auditoria.
- Não mesclar automaticamente: preservar tanto os fluxos funcionais da tag quanto melhorias de CI, segurança e documentação da main; revisar cada alteração antes de integração.

## Evidências de código da versão distribuída

- `app/(tabs)/catalogo.tsx` chama `searchProducts` e permite selecionar produto.
- `src/features/catalog/api.ts` consulta `GET /products` com paginação de 30 itens e valida estrutura de `brand`, `category` e `barcodes`.
- `src/features/catalog/presentation.ts` usa `product.brand?.name` e mostra marca ausente quando o backend envia `brand: null`. Não deduzir marca por palavras do nome sem validação.
- `app/(tabs)/listas.tsx` usa `getShoppingItems`, `addShoppingItem`, `toggleShoppingItem` e `deleteShoppingItem`.
- `src/features/lists/storage.ts` cria `shopping_items` em SQLite e persiste nome, ID de produto, nome selecionado, estado de compra e data de criação. Não há, nesse módulo, entidade de múltiplas listas, data planejada ou quantidade.
- A presença do SQLite não significa que todo o catálogo esteja armazenado offline: a busca de produtos usa API HTTP.

## Problemas relatados a reproduzir

1. Busca de arroz mostra resultados de amido de arroz e marcas ausentes, incluindo nomes que mencionam Maizena e Coringa. Verificar dados reais no backend antes de atribuir marcas.
2. Rolagem longa no catálogo prejudica seleção. Definir navegação limitada e filtros, evitando rolagem infinita.
3. Fluxo de listas carece de estrutura, quantidade, data, lembrete e edição eficiente.
4. Alternância de tema parece travar em aparelho físico. Instrumentar desempenho antes de mudar a implementação.
5. Interface inicial e estados vazios têm conteúdo genérico; priorizar lista ativa, próxima compra e orçamento.
6. Fotografias de embalagem precisam corresponder à variante e GTIN, com origem e licença documentadas.

## Ordem de entrega e critérios de aceitação

1. **P0 #45:** reconciliar as linhas de desenvolvimento com inventário de arquivos, preservando histórico e dados. Testes de regressão de catálogo, listas e tema.
2. **P0 #46:** listas SQLite completas e persistentes, migração dos itens existentes sem perda de dados; criar/editar listas, quantidade, unidades, marcar comprado e data planejada.
3. **P0 #47:** validar origem de marca, categoria e variante, preservando nome original e corrigindo dados confirmados.
4. **P1 #48 e #51:** busca com navegação explícita, resultados relevantes, cache offline e imagens verificadas.
5. **P1 #49 e #50:** auditoria visual Android e diagnóstico de troca de tema.
6. **P1 #52 e #53:** documentação rastreável e desenho de conta opcional sem bloquear modo offline.

## Não afirmar sem evidência

- A versão 0.1.6 não foi executada em aparelho físico nesta auditoria.
- Nenhum teste de migração ou compatibilidade entre APKs foi realizado.
- Não foi confirmada a origem das marcas ausentes no banco PostgreSQL.
- Não foi validada a licença nem a correspondência das imagens dos produtos.
- Nenhuma publicação de produção foi realizada por esta auditoria.
