import { useTheme } from '../../src/theme/ThemeProvider';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import { searchProducts, type CatalogProduct } from '../../src/features/catalog/api';
import { presentProduct, uniqueProductsById } from '../../src/features/catalog/presentation';
import { addShoppingItem, selectShoppingProduct } from '../../src/features/lists/storage';

function friendlyName(name: string): string {
  const cleaned = name.replace(/\s+/g, ' ').trim().toLocaleLowerCase('pt-BR');
  const titled = cleaned.replace(
    /(^|[\s/-])([\p{L}])/gu,
    (_, space: string, letter: string) => space + letter.toLocaleUpperCase('pt-BR'),
  );
  return titled.replace(
    /\b(\d+(?:[.,]\d+)?)\s*(Kg|Gr|G|Ml|L)\b/gi,
    (_, amount: string, unit: string) =>
      amount +
      ' ' +
      (unit.toLowerCase() === 'kg' ? 'kg' : unit.toLowerCase() === 'gr' ? 'g' : unit.toLowerCase()),
  );
}

function typesFor(name: string): string[] {
  const key = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (key.includes('arroz')) return ['Branco', 'Integral', 'Parboilizado', 'Arbóreo', 'Outros'];
  if (key.includes('feijao')) return ['Carioca', 'Preto', 'Fradinho', 'Branco', 'Outros'];
  if (key.includes('leite'))
    return ['Integral', 'Desnatado', 'Semidesnatado', 'Sem lactose', 'Outros'];
  if (key.includes('cafe')) return ['Torrado e moído', 'Solúvel', 'Em grãos', 'Cápsulas', 'Outros'];
  if (key.includes('acai')) return ['Tradicional', 'Zero açúcar', 'Com guaraná', 'Outros'];
  if (key.includes('refrigerante')) return ['Cola', 'Guaraná', 'Laranja', 'Uva', 'Limão', 'Outros'];
  return [];
}

export default function CatalogScreen() {
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams<{ query?: string; itemId?: string; listId?: string }>();
  const router = useRouter();
  const linkedListId =
    typeof params.listId === 'string' && /^[1-9][0-9]*$/.test(params.listId)
      ? Number(params.listId)
      : 1;
  const linkedItemId =
    typeof params.itemId === 'string' && /^\d+$/.test(params.itemId) ? Number(params.itemId) : null;
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [choosingType, setChoosingType] = useState(true);
  useEffect(() => {
    if (typeof params.query === 'string' && params.query.trim()) {
      latestQuery.current = params.query.trim();
      setQuery(params.query.trim());
      setSelectedType(null);
      setChoosingType(true);
    }
  }, [params.query, params.itemId]);
  const [query, setQuery] = useState('');
  const availableTypes = typesFor(query);
  const typeStep = choosingType && availableTypes.length > 0;
  const latestQuery = useRef('');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [page, setPage] = useState(1);
  const [loadedPage, setLoadedPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [manualSaving, setManualSaving] = useState(false);
  const selectingProduct = useRef(false);
  const [refresh, setRefresh] = useState(0);
  const [brandFilter, setBrandFilter] = useState<string | null>(null);
  const [expandedOriginalIds, setExpandedOriginalIds] = useState<string[]>([]);
  useEffect(() => {
    const term = query.trim();
    if (typeStep) return;
    if (term === search) return;
    const timer = setTimeout(() => {
      setProducts([]);
      setHasMore(false);
      setPage(1);
      setLoadedPage(0);
      setSearch(term);
      setNotice('');
      setBrandFilter(null);
    }, 450);
    return () => clearTimeout(timer);
  }, [query, search, typeStep]);
  useFocusEffect(
    useCallback(() => {
      if (latestQuery.current.trim()) setRefresh((v) => v + 1);
    }, []),
  );
  useEffect(() => {
    if (!search.trim() || typeStep || query.trim() !== search) {
      setProducts([]);
      setHasMore(false);
      setLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    searchProducts(search, page, selectedType ?? undefined, controller.signal)
      .then((result) => {
        if (!active || latestQuery.current.trim() !== search) return;
        setProducts(uniqueProductsById(result.items));
        setHasMore(result.hasMore && result.items.length > 0);
        setLoadedPage(page);
      })
      .catch((e: unknown) => {
        if (active && latestQuery.current.trim() === search) {
          setHasMore(false);
          setError(e instanceof Error ? e.message : 'Erro de conexão.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [search, query, page, refresh, typeStep, selectedType]);
  const submit = () => {
    latestQuery.current = query.trim();
    setLoadedPage(0);
    setProducts([]);
    setHasMore(false);
    setError('');
    setNotice('');
    setBrandFilter(null);
    setPage(1);
    setSearch(query.trim());
    setChoosingType(false);
    setRefresh((v) => v + 1);
  };
  const chooseType = (type: string | null) => {
    setSelectedType(type);
    setBrandFilter(null);
    const term = query.trim();
    const next = term;
    latestQuery.current = next;
    setQuery(next);
    setSearch(next);
    setProducts([]);
    setLoadedPage(0);
    setHasMore(false);
    setPage(1);
    setChoosingType(false);
    setRefresh((v) => v + 1);
  };
  const normalized = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR');
  const visibleProducts = query.trim() !== search ? [] : products;
  const sortedProducts = [...visibleProducts].sort((a, b) => {
    const term = normalized(search);
    const rank = (product: CatalogProduct) => {
      const name = normalized(product.name);
      const category = normalized(product.category?.name ?? '');
      const starts = name.startsWith(term);
      const food = /alimento|mercearia|cereal|grao|basico|supermercado|arroz|feijao/.test(category);
      const pet = /pet|animal|racao|cao|gato|cachorro/.test(category + ' ' + name);
      return (
        (starts ? 100 : name.includes(' ' + term) ? 40 : 0) + (food ? 30 : 0) - (pet ? 100 : 0)
      );
    };
    return rank(b) - rank(a);
  });
  const addManual = async () => {
    if (!query.trim() || manualSaving) return;
    setManualSaving(true);
    try {
      await addShoppingItem(query.trim(), null, null, linkedListId);
      setNotice(query.trim() + ' adicionado à lista.');
    } catch {
      setNotice('Não foi possível salvar o produto.');
    } finally {
      setManualSaving(false);
    }
  };
  const selectionLabel = (product: CatalogProduct) => {
    const label = friendlyName(presentProduct(product).displayName);
    const brand = product.brand?.name?.trim();
    if (!brand || label.toLocaleLowerCase('pt-BR').includes(brand.toLocaleLowerCase('pt-BR')))
      return label;
    return label + ' · ' + friendlyName(brand);
  };
  const add = async (product: CatalogProduct) => {
    if (selectingProduct.current) return;
    selectingProduct.current = true;
    try {
      if (linkedItemId !== null) {
        await selectShoppingProduct(
          linkedItemId,
          product.id,
          selectionLabel(product),
          linkedListId,
        );
        router.replace('/(tabs)/listas');
        return;
      }
      await addShoppingItem(
        friendlyName(presentProduct(product).displayName),
        product.id,
        selectionLabel(product),
        linkedListId,
      );
      setNotice('Produto adicionado à lista.');
    } catch {
      setNotice('Não foi possível salvar na lista.');
    } finally {
      selectingProduct.current = false;
    }
  };
  const groups = new Map<string, CatalogProduct[]>();
  for (const product of sortedProducts) {
    const brand = product.brand?.name?.trim() || 'Sem marca informada';
    const current = groups.get(brand) ?? [];
    current.push(product);
    groups.set(brand, current);
  }
  return (
    <Screen>
      <AppText variant="title" style={{ fontSize: 28 }}>
        {linkedItemId !== null
          ? friendlyName(typeof params.query === 'string' ? params.query : query)
          : 'Catálogo'}
      </AppText>
      <AppText muted>
        {linkedItemId !== null
          ? 'Escolha o tipo e depois a marca. Sua lista continua com um único item.'
          : 'Encontre marcas e embalagens.'}
      </AppText>
      {linkedItemId !== null && !choosingType && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar aos tipos"
          onPress={() => {
            setChoosingType(true);
            setSelectedType(null);
            setProducts([]);
            setSearch('');
          }}
        >
          <AppText style={{ color: colors.primary, fontWeight: '700' }}>‹ Tipos de produto</AppText>
        </Pressable>
      )}
      {typeStep && (
        <View style={{ gap: 10 }}>
          <AppText variant="subtitle">Qual tipo você procura?</AppText>
          {availableTypes.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {availableTypes.map((type) => (
                <Pressable
                  key={type}
                  accessibilityRole="button"
                  accessibilityLabel={'Tipo ' + type}
                  onPress={() => chooseType(type)}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <AppText>{type}</AppText>
                </Pressable>
              ))}
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver todos os tipos e marcas"
            onPress={() => chooseType(null)}
            style={[styles.manual, { backgroundColor: colors.primarySoft }]}
          >
            <AppText style={{ color: colors.primary, fontWeight: '700' }}>
              Ver todos os produtos e marcas ›
            </AppText>
          </Pressable>
        </View>
      )}
      {(!typeStep || linkedItemId === null) && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            testID="catalog-search"
            accessibilityLabel="Pesquisar produtos"
            value={query}
            onChangeText={(value) => {
              latestQuery.current = value;
              setQuery(value);
              setSelectedType(null);
              setBrandFilter(null);
              setChoosingType(true);
            }}
            onSubmitEditing={submit}
            returnKeyType="search"
            autoCorrect={false}
            placeholder="Digite o produto que procura"
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholderTextColor={colors.muted}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buscar produtos"
            onPress={submit}
            style={[styles.searchButton, { backgroundColor: colors.primary }]}
          >
            <AppText style={{ color: isDark ? '#102518' : '#FFFFFF', fontWeight: '700' }}>
              Buscar
            </AppText>
          </Pressable>
        </View>
      )}
      {!search && !query.trim() && linkedItemId === null && (
        <>
          <AppText variant="subtitle">Buscas rápidas</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['Arroz', 'Feijão', 'Leite', 'Café', 'Açúcar', 'Macarrão'].map((term) => (
              <Pressable
                key={term}
                accessibilityRole="button"
                onPress={() => {
                  latestQuery.current = term;
                  setQuery(term);
                  setProducts([]);
                  setNotice('');
                  setSearch(term);
                  setSelectedType(null);
                  setChoosingType(true);
                  setBrandFilter(null);
                  setLoadedPage(0);
                  setHasMore(false);
                  setPage(1);
                }}
                style={[
                  styles.chip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <AppText>{term}</AppText>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {!!query.trim() && !typeStep && availableTypes.length > 0 && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setChoosingType(true);
            setSelectedType(null);
            setSearch('');
            setProducts([]);
          }}
        >
          <AppText style={{ color: colors.primary }}>Escolher outro tipo de produto</AppText>
        </Pressable>
      )}
      {!!search && !typeStep && (
        <AppText variant="subtitle">
          {selectedType ? friendlyName(selectedType) + ' · ' : ''}Marcas e embalagens
        </AppText>
      )}
      {!!query.trim() && linkedItemId === null && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Adicionar ' + query.trim() + ' sem catálogo'}
          disabled={manualSaving}
          onPress={() => void addManual()}
          style={[styles.manual, { backgroundColor: colors.primarySoft }]}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <AppText style={{ color: colors.primary, fontWeight: '700' }}>
              Adicionar “{query.trim()}” à minha lista
            </AppText>
            <AppText variant="caption" muted>
              Funciona mesmo sem conexão e sem encontrar um produto exato.
            </AppText>
          </View>
          <AppText style={{ color: colors.primary, fontSize: 23 }}>+</AppText>
        </Pressable>
      )}
      {!!notice && (
        <View style={[styles.notice, { backgroundColor: colors.primarySoft }]}>
          <AppText>{notice}</AppText>
        </View>
      )}
      {!typeStep && !!error && (
        <View>
          <AppText style={{ color: colors.danger }}>{error}</AppText>
          <Pressable onPress={() => setRefresh((v) => v + 1)}>
            <AppText style={{ color: colors.primary }}>Tentar novamente</AppText>
          </Pressable>
        </View>
      )}
      {!typeStep && groups.size > 1 && (
        <View style={{ gap: 8 }}>
          <AppText variant="caption" muted>
            Filtrar por marca
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setBrandFilter(null)}
              style={[
                styles.chip,
                {
                  borderColor: colors.border,
                  backgroundColor: brandFilter === null ? colors.primarySoft : colors.surface,
                },
              ]}
            >
              <AppText>Todas</AppText>
            </Pressable>
            {[...groups.keys()].map((brand) => (
              <Pressable
                key={brand}
                accessibilityRole="button"
                onPress={() => setBrandFilter(brand)}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.border,
                    backgroundColor: brandFilter === brand ? colors.primarySoft : colors.surface,
                  },
                ]}
              >
                <AppText>{friendlyName(brand)}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {!typeStep &&
        [...groups.entries()]
          .filter(([brand]) => !brandFilter || brandFilter === brand)
          .map(([brand, variants]) => (
            <View key={brand} style={{ gap: 8 }}>
              <View style={styles.brandHeading}>
                <AppText variant="subtitle">{friendlyName(brand)}</AppText>
                <AppText variant="caption" muted>
                  {variants.length} {variants.length === 1 ? 'opção' : 'opções'}
                </AppText>
              </View>
              <View
                style={[
                  styles.brandGroup,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {variants.map((product, index) => (
                  <View key={product.id}>
                    {index > 0 && (
                      <View style={[styles.separator, { backgroundColor: colors.border }]} />
                    )}
                    <View style={styles.result}>
                      <View style={{ flex: 1, gap: 3 }}>
                        <AppText style={{ fontWeight: '600' }}>
                          {friendlyName(presentProduct(product).displayName)}
                        </AppText>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={'Ver nome original de ' + product.name}
                          onPress={() =>
                            setExpandedOriginalIds((current) =>
                              current.includes(product.id)
                                ? current.filter((id) => id !== product.id)
                                : [...current, product.id],
                            )
                          }
                        >
                          <AppText variant="caption" style={{ color: colors.primary }}>
                            {expandedOriginalIds.includes(product.id)
                              ? 'Ocultar nome original'
                              : 'Ver nome original'}
                          </AppText>
                        </Pressable>
                        {expandedOriginalIds.includes(product.id) && (
                          <AppText variant="caption" muted>
                            {product.name}
                          </AppText>
                        )}
                        <AppText variant="caption" muted>
                          {[
                            presentProduct(product).packageLabel,
                            product.category?.name?.toLowerCase() === 'commodities'
                              ? null
                              : product.category?.name,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </AppText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          (linkedItemId !== null ? 'Selecionar ' : 'Adicionar ') + product.name
                        }
                        onPress={() => void add(product)}
                        style={[styles.addButton, { backgroundColor: colors.primarySoft }]}
                      >
                        <AppText
                          style={{
                            color: colors.primary,
                            fontSize: linkedItemId !== null ? 13 : 23,
                            fontWeight: '700',
                          }}
                        >
                          {linkedItemId !== null ? 'Escolher' : '+'}
                        </AppText>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ))}
      {!typeStep && loading && <ActivityIndicator color={colors.primary} />}
      {!typeStep &&
        !loading &&
        !!search &&
        !error &&
        visibleProducts.length === 0 &&
        !selectedType && (
          <AppText muted>
            {page > 1
              ? 'Nenhum produto nesta página. Volte à página anterior.'
              : 'Nenhum resultado. Tente um nome mais simples.'}
          </AppText>
        )}
      {!typeStep && !loading && !!selectedType && products.length === 0 && !error && (
        <AppText muted>
          Nenhum produto desse tipo encontrado. Escolha outro tipo ou ajuste a pesquisa.
        </AppText>
      )}
      {!typeStep &&
        !loading &&
        !error &&
        !!search &&
        loadedPage === page &&
        (page > 1 || hasMore) && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Página anterior"
              disabled={page === 1}
              onPress={() => {
                setBrandFilter(null);
                setProducts([]);
                setPage((v) => Math.max(1, v - 1));
              }}
              style={[styles.chip, { borderColor: colors.border, opacity: page === 1 ? 0.4 : 1 }]}
            >
              <AppText>Anterior</AppText>
            </Pressable>
            <AppText variant="caption" muted>
              Página {page}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Próxima página"
              disabled={!hasMore}
              onPress={() => {
                setBrandFilter(null);
                setProducts([]);
                setPage((v) => v + 1);
              }}
              style={[styles.chip, { borderColor: colors.border, opacity: hasMore ? 1 : 0.4 }]}
            >
              <AppText>Próxima</AppText>
            </Pressable>
          </View>
        )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 50, fontSize: 15 },
  searchButton: { height: 50, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 14 },
  chip: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22 },
  empty: { borderRadius: 18, padding: 20, gap: 8, marginTop: 8 },
  notice: { borderRadius: 12, padding: 12 },
  manual: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14 },
  brandHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  brandGroup: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  separator: { height: 1, marginHorizontal: 14 },
  result: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  addButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
});
