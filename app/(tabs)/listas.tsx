import { useTheme } from '../../src/theme/ThemeProvider';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import { addShoppingItem, deleteShoppingItem, getShoppingItems, toggleShoppingItem, type ShoppingItem } from '../../src/features/lists/storage';
import { colors, radii, spacing } from '../../src/theme/tokens';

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
  return (
    <Screen>
      <AppText variant="title">Minha lista</AppText>
      <AppText muted>Os itens ficam salvos no aparelho e funcionam sem internet.</AppText>
      <TextInput testID="list-item-input" value={name} onChangeText={setName} onSubmitEditing={() => void add()} returnKeyType="done" placeholder="Adicionar produto" style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} placeholderTextColor={colors.muted} />
      <Pressable accessibilityRole="button" onPress={() => void add()} style={[styles.button, { backgroundColor: colors.primary }]}><AppText style={[styles.buttonText, { color: isDark ? '#102518' : '#FFFFFF' }]}>Adicionar</AppText></Pressable>
      {!!error && <AppText style={[styles.error, { color: colors.danger }]}>{error}</AppText>}
      {items.length === 0 && <AppText muted>Sua lista está vazia. Adicione um produto ou escolha no catálogo.</AppText>}
      {items.map(item => (
        <View key={item.id} style={[styles.item, { backgroundColor: colors.surface }]}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!item.checked }} onPress={() => void toggle(item)} style={styles.check}>
            <AppText style={[styles.checkText, { color: colors.primary }]}>{item.checked ? '☑' : '☐'}</AppText>
          </Pressable>
          <Pressable onPress={() => void toggle(item)} style={styles.itemName}><AppText style={item.checked ? [styles.done, { color: colors.muted }] : undefined}>{item.name}</AppText></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={'Excluir ' + item.name} onPress={() => void remove(item)}><AppText style={[styles.delete, { color: colors.danger }]}>Excluir</AppText></Pressable>
        </View>
      ))}
      {items.length > 0 && <AppText variant="caption" muted>{items.filter(item => !!item.checked).length} de {items.length} concluídos</AppText>}
    </Screen>
  );
}
const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.md, fontSize: 16, color: colors.text },
  button: { backgroundColor: colors.primary, borderRadius: radii.md, padding: spacing.md, alignItems: 'center' },
  buttonText: { color: colors.surface, fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md, gap: spacing.sm },
  check: { padding: spacing.xs },
  checkText: { fontSize: 24, color: colors.primary },
  itemName: { flex: 1 },
  done: { textDecorationLine: 'line-through', color: colors.muted },
  delete: { color: colors.danger, fontSize: 13 },
  error: { color: colors.danger },
});
