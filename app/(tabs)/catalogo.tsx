import { useTheme } from '../../src/theme/ThemeProvider';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import { searchProducts, type CatalogProduct } from '../../src/features/catalog/api';
import { addShoppingItem } from '../../src/features/lists/storage';
import { colors, radii, spacing } from '../../src/theme/tokens';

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
  const [refresh, setRefresh] = useState(0);
  useFocusEffect(useCallback(() => { setRefresh(v => v + 1); }, []));
  useEffect(() => {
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
  const submit = () => { setProducts([]); setPage(1); setSearch(query); setRefresh(v => v + 1); };
  const add = async (product: CatalogProduct) => {
    try {
      await addShoppingItem(product.name, product.id);
      setNotice(product.name + ' adicionado à lista.');
    } catch { setNotice('Não foi possível salvar na lista.'); }
  };
  return (
    <Screen>
      <AppText variant="title">Catálogo</AppText>
      <AppText muted>Busque produtos reais e adicione à sua lista, mesmo para usar depois sem internet.</AppText>
      <TextInput testID="catalog-search" value={query} onChangeText={setQuery} onSubmitEditing={submit} returnKeyType="search" placeholder="Ex.: arroz, leite, café" style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} placeholderTextColor={colors.muted} />
      <Pressable accessibilityRole="button" onPress={submit} style={[styles.button, { backgroundColor: colors.primary }]}><AppText style={[styles.buttonText, { color: isDark ? '#102518' : '#FFFFFF' }]}>Buscar</AppText></Pressable>
      {!!notice && <AppText>{notice}</AppText>}
      {!!error && <View><AppText style={[styles.error, { color: colors.danger }]}>{error}</AppText><Pressable onPress={() => setRefresh(v => v + 1)}><AppText style={[styles.link, { color: colors.primary }]}>Tentar novamente</AppText></Pressable></View>}
      {products.map(product => (
        <View key={product.id} style={[styles.card, { backgroundColor: colors.surface }]}>
          <AppText style={styles.productName}>{product.name}</AppText>
          <AppText variant="caption" muted>{[product.category?.name, product.quantity && product.unit ? product.quantity + ' ' + product.unit : null, product.barcodes?.[0]?.gtin].filter(Boolean).join(' · ')}</AppText>
          <Pressable accessibilityRole="button" onPress={() => void add(product)} style={styles.add}><AppText style={[styles.link, { color: colors.primary }]}>+ Adicionar à lista</AppText></Pressable>
        </View>
      ))}
      {loading && <ActivityIndicator color={colors.primary} />}
      {!loading && !error && products.length === 0 && <AppText muted>Nenhum produto encontrado.</AppText>}
      {!loading && hasMore && <Pressable accessibilityRole="button" onPress={() => setPage(v => v + 1)} style={[styles.button, { backgroundColor: colors.primary }]}><AppText style={[styles.buttonText, { color: isDark ? '#102518' : '#FFFFFF' }]}>Carregar mais</AppText></Pressable>}
    </Screen>
  );
}
const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radii.md, padding: spacing.md, color: colors.text, fontSize: 16 },
  button: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: radii.md, alignItems: 'center' },
  buttonText: { color: colors.surface, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md, gap: spacing.sm },
  productName: { fontWeight: '700' },
  add: { paddingVertical: spacing.sm },
  link: { color: colors.primary, fontWeight: '700' },
  error: { color: colors.danger },
});
