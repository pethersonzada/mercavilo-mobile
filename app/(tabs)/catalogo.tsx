import { useTheme } from '../../src/theme/ThemeProvider';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import { searchProducts, type CatalogProduct } from '../../src/features/catalog/api';
import { addShoppingItem } from '../../src/features/lists/storage';

export default function CatalogScreen() {
  const { colors, isDark } = useTheme();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [manualSaving, setManualSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const term = query.trim();
    if (term === search) return;
    const timer = setTimeout(() => {
      setProducts([]);
      setHasMore(false);
      setPage(1);
      setSearch(term);
      setNotice('');
    }, 450);
    return () => clearTimeout(timer);
  }, [query, search]);
  useFocusEffect(useCallback(() => { if (search.trim()) setRefresh(v => v + 1); }, [search]));
  useEffect(() => {
    if (!search.trim()) { setProducts([]); setHasMore(false); setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError('');
    searchProducts(search, page).then(result => {
      if (!active) return;
      setProducts(current => page === 1 ? result.items : [...current, ...result.items]);
      setHasMore(result.hasMore);
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Erro de conexão.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, page, refresh]);
  const submit = () => { setProducts([]); setNotice(''); setPage(1); setSearch(query.trim()); setRefresh(v => v + 1); };
  const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  const sortedProducts = [...products].sort((a, b) => {
    const term = normalized(search);
    const rank = (product: CatalogProduct) => {
      const name = normalized(product.name);
      const category = normalized(product.category?.name ?? '');
      const starts = name.startsWith(term);
      const food = /alimento|mercearia|cereal|grao|basico|supermercado|arroz|feijao/.test(category);
      const pet = /pet|animal|racao|cao|gato|cachorro/.test(category + ' ' + name);
      return (starts ? 100 : name.includes(' ' + term) ? 40 : 0) + (food ? 30 : 0) - (pet ? 100 : 0);
    };
    return rank(b) - rank(a);
  });
  const addManual = async () => {
    if (!query.trim() || manualSaving) return;
    setManualSaving(true);
    try {
      await addShoppingItem(query.trim());
      setNotice(query.trim() + ' adicionado à lista.');
    } catch {
      setNotice('Não foi possível salvar o produto.');
    } finally {
      setManualSaving(false);
    }
  };
  const add = async (product: CatalogProduct) => {
    try {
      await addShoppingItem(product.name, product.id);
      setNotice(product.name + ' adicionado à lista.');
    } catch { setNotice('Não foi possível salvar na lista.'); }
  };
  return (
    <Screen>
      <AppText variant="title" style={{ fontSize: 28 }}>Encontrar produtos</AppText>
      <AppText muted>Pesquise pelo nome do produto. Adicione à lista com um toque.</AppText>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          testID="catalog-search"
          accessibilityLabel="Pesquisar produtos"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={submit}
          returnKeyType="search"
          autoCorrect={false}
          placeholder="Digite o produto que procura"
          style={[styles.input, { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          placeholderTextColor={colors.muted}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Buscar produtos" onPress={submit} style={[styles.searchButton, { backgroundColor: colors.primary }]}>
          <AppText style={{ color: isDark ? '#102518' : '#FFFFFF', fontWeight: '700' }}>Buscar</AppText>
        </Pressable>
      </View>
      {!search && (
        <>
          <AppText variant="subtitle">Buscas rápidas</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['Arroz', 'Feijão', 'Leite', 'Café', 'Açúcar', 'Macarrão'].map(term => (
              <Pressable key={term} accessibilityRole="button" onPress={() => { setQuery(term); setProducts([]); setNotice(''); setSearch(term); setPage(1); }} style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppText>{term}</AppText>
              </Pressable>
            ))}
          </View>
          <View style={[styles.empty, { backgroundColor: colors.primarySoft }]}>
            <AppText variant="subtitle">O que você precisa comprar?</AppText>
            <AppText muted>Escolha uma busca rápida ou digite um produto acima para consultar o catálogo.</AppText>
          </View>
        </>
      )}
      {!!search && <AppText variant="subtitle">Resultados para “{search}”</AppText>}
      {!!query.trim() && (
        <Pressable accessibilityRole="button" accessibilityLabel={'Adicionar ' + query.trim() + ' sem catálogo'} disabled={manualSaving} onPress={() => void addManual()} style={[styles.manual, { backgroundColor: colors.primarySoft }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText style={{ color: colors.primary, fontWeight: '700' }}>Adicionar “{query.trim()}” à minha lista</AppText>
            <AppText variant="caption" muted>Funciona mesmo sem conexão e sem encontrar um produto exato.</AppText>
          </View>
          <AppText style={{ color: colors.primary, fontSize: 23 }}>+</AppText>
        </Pressable>
      )}
      {!!notice && <View style={[styles.notice, { backgroundColor: colors.primarySoft }]}><AppText>{notice}</AppText></View>}
      {!!error && <View><AppText style={{ color: colors.danger }}>{error}</AppText><Pressable onPress={() => setRefresh(v => v + 1)}><AppText style={{ color: colors.primary }}>Tentar novamente</AppText></Pressable></View>}
      {sortedProducts.map(product => (
        <View key={product.id} style={[styles.result, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText style={{ fontWeight: '700' }}>{product.name}</AppText>
            <AppText variant="caption" muted>{[product.category?.name, product.quantity && product.unit ? product.quantity + ' ' + product.unit : null].filter(Boolean).join(' · ')}</AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={'Adicionar ' + product.name + ' à lista'} onPress={() => void add(product)} style={[styles.addButton, { backgroundColor: colors.primarySoft }]}>
            <AppText style={{ color: colors.primary, fontSize: 23, fontWeight: '600' }}>+</AppText>
          </Pressable>
        </View>
      ))}
      {loading && <ActivityIndicator color={colors.primary} />}
      {!loading && !!search && !error && products.length === 0 && <AppText muted>Nenhum resultado. Tente um nome mais simples.</AppText>}
      {!loading && !error && hasMore && <Pressable accessibilityRole="button" onPress={() => setPage(v => v + 1)} style={[styles.chip, { borderColor: colors.border, borderWidth: 1 }]}><AppText style={{ color: colors.primary, textAlign: 'center', fontWeight: '700' }}>Mostrar mais produtos</AppText></Pressable>}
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
  result: { borderWidth: 1, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  addButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
});
