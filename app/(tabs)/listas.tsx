import { useTheme } from '../../src/theme/ThemeProvider';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import { addShoppingItem, deleteShoppingItem, getShoppingItems, toggleShoppingItem, type ShoppingItem } from '../../src/features/lists/storage';

export default function ListsScreen() {
  const { colors, isDark } = useTheme();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    try { setItems(await getShoppingItems()); setError(''); }
    catch { setError('Não foi possível abrir a lista local.'); }
  }, []);
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  const add = async () => {
    try { await addShoppingItem(name); setName(''); await reload(); }
    catch { setError('Digite um nome de produto válido.'); }
  };
  const toggle = async (item: ShoppingItem) => {
    try { await toggleShoppingItem(item.id, !item.checked); await reload(); }
    catch { setError('Não foi possível atualizar o item.'); }
  };
  const remove = async (item: ShoppingItem) => {
    try { await deleteShoppingItem(item.id); await reload(); }
    catch { setError('Não foi possível excluir o item.'); }
  };
  const done = items.filter(item => !!item.checked).length;
  return (
    <Screen>
      <AppText variant="title" style={{ fontSize: 28 }}>Lista de compras</AppText>
      <AppText muted>{items.length === 0 ? 'Sua lista começa aqui.' : done + ' de ' + items.length + ' itens comprados'}</AppText>
      {items.length > 0 && <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 6, overflow: 'hidden' }}><View style={{ width: (done / items.length * 100) + '%', height: 6, backgroundColor: colors.primary }} /></View>}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          testID="list-item-input"
          accessibilityLabel="Nome do produto"
          value={name}
          onChangeText={setName}
          onSubmitEditing={() => void add()}
          returnKeyType="done"
          placeholder="O que falta comprar?"
          style={[styles.input, { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          placeholderTextColor={colors.muted}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Adicionar produto" onPress={() => void add()} style={[styles.add, { backgroundColor: colors.primary }]}>
          <AppText style={{ color: isDark ? '#102518' : '#FFFFFF', fontWeight: '800', fontSize: 23 }}>+</AppText>
        </Pressable>
      </View>
      {!!error && <AppText style={{ color: colors.danger }}>{error}</AppText>}
      {items.length === 0 && (
        <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="subtitle">Sua lista está vazia</AppText>
          <AppText muted>Adicione um produto acima ou encontre itens no catálogo. Sua lista funciona sem internet.</AppText>
        </View>
      )}
      {items.length > 0 && <AppText variant="subtitle">Itens da lista</AppText>}
      {items.map(item => (
        <View key={item.id} style={[styles.item, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!item.checked }} onPress={() => void toggle(item)} style={[styles.check, { borderColor: colors.primary, backgroundColor: item.checked ? colors.primary : 'transparent' }]}>
            {item.checked && <AppText style={{ color: isDark ? '#102518' : '#FFFFFF', fontWeight: '800' }}>✓</AppText>}
          </Pressable>
          <Pressable onPress={() => void toggle(item)} style={{ flex: 1, paddingVertical: 6 }}>
            <AppText style={item.checked ? { textDecorationLine: 'line-through', color: colors.muted } : undefined}>{item.name}</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={'Excluir ' + item.name} onPress={() => void remove(item)} style={{ padding: 8 }}>
            <AppText variant="caption" style={{ color: colors.danger }}>Excluir</AppText>
          </Pressable>
        </View>
      ))}
    </Screen>
  );
}
const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 14, height: 50, paddingHorizontal: 14, fontSize: 15 },
  add: { width: 52, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  empty: { borderWidth: 1, borderRadius: 18, padding: 22, gap: 10, marginTop: 12 },
  item: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 12, gap: 12 },
  check: { width: 25, height: 25, borderWidth: 2, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
