import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import {
  addShoppingItem,
  deleteShoppingItem,
  getShoppingItems,
  toggleShoppingItem,
  type ShoppingItem,
} from '../../src/features/lists/storage';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  createShoppingList,
  deleteShoppingList,
  getShoppingLists,
  renameShoppingList,
  type ShoppingList,
} from '../../src/features/lists/collections';
import { updateShoppingItemQuantity } from '../../src/features/lists/quantities';
import { moveShoppingItem } from '../../src/features/lists/reorder';

export default function ListsScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const reloadSequence = useRef(0);
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [listId, setListId] = useState(1);
  const [listName, setListName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [quantityText, setQuantityText] = useState('1');
  const [unitText, setUnitText] = useState('un');
  const reload = useCallback(async () => {
    const sequence = ++reloadSequence.current;
    try {
      const nextLists = await getShoppingLists();
      const nextItems = await getShoppingItems(listId);
      if (sequence !== reloadSequence.current) return;
      setLists(nextLists);
      setItems(nextItems);
      setError('');
    } catch {
      if (sequence === reloadSequence.current) {
        setError('Não foi possível abrir sua lista neste aparelho.');
      }
    }
  }, [listId]);
  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        reloadSequence.current += 1;
      };
    }, [reload]),
  );

  const add = async () => {
    if (!name.trim()) return;
    try {
      await addShoppingItem(name, null, null, listId);
      setName('');
      await reload();
    } catch {
      setError('Não foi possível adicionar o produto.');
    }
  };
  const reuse = async (item: ShoppingItem) => {
    try {
      await addShoppingItem(item.name, item.productId, item.selectedProductName, listId);
      setName('');
      await reload();
    } catch {
      setError('Não foi possível colocar o produto de volta na lista.');
    }
  };
  const toggle = async (item: ShoppingItem) => {
    try {
      await toggleShoppingItem(item.id, !item.checked, listId);
      await reload();
    } catch {
      setError('Não foi possível atualizar o item.');
    }
  };
  const remove = (item: ShoppingItem) => {
    Alert.alert('Remover produto?', item.name, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          void deleteShoppingItem(item.id, listId)
            .then(reload)
            .catch(() => {
              setError('Não foi possível remover o produto.');
            });
        },
      },
    ]);
  };
  const saveQuantity = async (item: ShoppingItem) => {
    const quantity = Number(quantityText.replace(',', '.'));
    try {
      await updateShoppingItemQuantity(item.id, quantity, unitText, listId);
      setEditingId(null);
      await reload();
    } catch {
      setError('Informe uma quantidade maior que zero e uma unidade válida.');
    }
  };
  const createList = async () => {
    if (!listName.trim()) return;
    try {
      const id = await createShoppingList(listName);
      setListName('');
      setListId(id);
    } catch {
      setError('Não foi possível criar a lista.');
    }
  };
  const renameList = async () => {
    if (!renameText.trim()) return;
    try {
      await renameShoppingList(listId, renameText);
      setRenaming(false);
      await reload();
    } catch {
      setError('Não foi possível renomear a lista.');
    }
  };
  const removeList = () => {
    if (listId === 1) return;
    Alert.alert('Excluir lista?', 'Todos os itens desta lista serão removidos.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deleteShoppingList(listId)
            .then(() => setListId(1))
            .catch(() => {
              setError('Não foi possível excluir a lista.');
            });
        },
      },
    ]);
  };
  const move = async (item: ShoppingItem, direction: 'up' | 'down') => {
    try {
      await moveShoppingItem(item.id, listId, direction);
      await reload();
    } catch {
      setError('Não foi possível mudar a ordem do produto.');
    }
  };
  const purchased = items.filter((item) => !!item.checked);
  const pending = items.filter((item) => !item.checked);
  const total = items.length;
  const progress = total ? (purchased.length / total) * 100 : 0;
  const suggestions =
    name.trim().length >= 2
      ? purchased
          .filter((item) =>
            item.name.toLocaleLowerCase('pt-BR').includes(name.trim().toLocaleLowerCase('pt-BR')),
          )
          .slice(0, 4)
      : [];

  const openSelection = (item: ShoppingItem) =>
    router.push({
      pathname: '/(tabs)/catalogo',
      params: { query: item.name, itemId: String(item.id), listId: String(listId) },
    });
  const renderItem = (item: ShoppingItem, index: number, count: number) => (
    <View key={item.id}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={item.name}
          accessibilityState={{ checked: !!item.checked }}
          onPress={() => void toggle(item)}
          style={[
            styles.check,
            {
              borderColor: item.checked ? colors.primary : colors.muted,
              backgroundColor: item.checked ? colors.primary : 'transparent',
            },
          ]}
        >
          {item.checked && (
            <AppText
              style={{ color: isDark ? '#102518' : '#FFFFFF', fontSize: 13, fontWeight: '800' }}
            >
              ✓
            </AppText>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Escolher produto para ' + item.name}
          onPress={() => openSelection(item)}
          style={styles.itemName}
        >
          <AppText
            style={
              item.checked
                ? { color: colors.muted, textDecorationLine: 'line-through' }
                : { color: colors.text }
            }
          >
            {item.name}
          </AppText>
          {!!item.selectedProductName && (
            <AppText variant="caption" muted>
              {item.selectedProductName}
            </AppText>
          )}
          <AppText variant="caption" muted>
            {item.quantity ?? 1} {item.unit ?? 'un'}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Escolher produto para ' + item.name}
          onPress={() => openSelection(item)}
          style={styles.choose}
        >
          <AppText style={{ color: colors.primary, fontSize: 22 }}>›</AppText>
        </Pressable>
        <View style={styles.reorder}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Subir ' + item.name}
            disabled={index === 0}
            onPress={() => void move(item, 'up')}
          >
            <AppText style={{ color: index === 0 ? colors.muted : colors.primary }}>↑</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Descer ' + item.name}
            disabled={index === count - 1}
            onPress={() => void move(item, 'down')}
          >
            <AppText style={{ color: index === count - 1 ? colors.muted : colors.primary }}>
              ↓
            </AppText>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Remover ' + item.name}
          hitSlop={8}
          onPress={() => remove(item)}
          style={styles.remove}
        >
          <AppText style={{ color: colors.muted, fontSize: 22, lineHeight: 26 }}>×</AppText>
        </Pressable>
      </View>
      {editingId === item.id ? (
        <View style={styles.quantityEditor}>
          <TextInput
            accessibilityLabel="Quantidade"
            keyboardType="decimal-pad"
            value={quantityText}
            onChangeText={setQuantityText}
            style={[styles.quantityInput, { color: colors.text, borderColor: colors.border }]}
          />
          <TextInput
            accessibilityLabel="Unidade"
            value={unitText}
            onChangeText={setUnitText}
            maxLength={20}
            style={[styles.quantityInput, { color: colors.text, borderColor: colors.border }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Salvar quantidade"
            onPress={() => void saveQuantity(item)}
          >
            <AppText style={{ color: colors.primary }}>Salvar</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar edição"
            onPress={() => setEditingId(null)}
          >
            <AppText muted>Cancelar</AppText>
          </Pressable>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Editar quantidade de ' + item.name}
          onPress={() => {
            setEditingId(item.id);
            setQuantityText(String(item.quantity ?? 1));
            setUnitText(item.unit ?? 'un');
          }}
          style={styles.editQuantity}
        >
          <AppText variant="caption" style={{ color: colors.primary }}>
            Editar quantidade
          </AppText>
        </Pressable>
      )}
      {index < count - 1 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
    </View>
  );

  return (
    <Screen>
      <View style={{ gap: 5 }}>
        <AppText variant="title" style={{ fontSize: 28 }}>
          {lists.find((list) => list.id === listId)?.name ?? 'Minha lista'}
        </AppText>
        <AppText muted>
          {total === 0
            ? 'Adicione o primeiro produto para começar.'
            : pending.length +
              (pending.length === 1 ? ' produto para comprar' : ' produtos para comprar')}
        </AppText>
      </View>

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {lists.map((list) => (
            <Pressable
              key={list.id}
              accessibilityRole="button"
              accessibilityLabel={'Abrir lista ' + list.name}
              onPress={() => setListId(list.id)}
              style={{
                padding: 10,
                borderRadius: 10,
                backgroundColor: listId === list.id ? colors.primarySoft : colors.surface,
              }}
            >
              <AppText>{list.name}</AppText>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput
            accessibilityLabel="Nome da nova lista"
            value={listName}
            onChangeText={setListName}
            placeholder="Nova lista..."
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Criar lista"
            onPress={() => void createList()}
          >
            <AppText style={{ color: colors.primary }}>Criar</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Renomear lista"
            onPress={() => {
              setRenameText(lists.find((list) => list.id === listId)?.name ?? '');
              setRenaming(true);
            }}
          >
            <AppText style={{ color: colors.primary }}>Renomear</AppText>
          </Pressable>
          {listId !== 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Excluir lista"
              onPress={removeList}
            >
              <AppText style={{ color: colors.danger }}>Excluir</AppText>
            </Pressable>
          )}
        </View>
      </View>
      {renaming && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TextInput
            accessibilityLabel="Novo nome da lista"
            value={renameText}
            onChangeText={setRenameText}
            style={[styles.input, { color: colors.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Salvar nome da lista"
            onPress={() => void renameList()}
          >
            <AppText style={{ color: colors.primary }}>Salvar</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar renomeação"
            onPress={() => setRenaming(false)}
          >
            <AppText muted>Cancelar</AppText>
          </Pressable>
        </View>
      )}
      <View
        style={[styles.composer, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <TextInput
          testID="list-item-input"
          accessibilityLabel="Nome do produto"
          value={name}
          onChangeText={setName}
          onSubmitEditing={() => void add()}
          returnKeyType="done"
          placeholder="Adicionar produto..."
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Adicionar produto"
          accessibilityState={{ disabled: !name.trim() }}
          disabled={!name.trim()}
          onPress={() => void add()}
          style={[
            styles.add,
            { backgroundColor: name.trim() ? colors.primary : colors.primarySoft },
          ]}
        >
          <AppText
            style={{
              color: name.trim() ? (isDark ? '#102518' : '#FFFFFF') : colors.primary,
              fontSize: 24,
              fontWeight: '700',
            }}
          >
            +
          </AppText>
        </Pressable>
      </View>

      {suggestions.length > 0 && (
        <View style={{ gap: 8 }}>
          <AppText variant="caption" muted>
            Você já comprou antes
          </AppText>
          <View
            style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            {suggestions.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={'Adicionar novamente ' + item.name}
                onPress={() => void reuse(item)}
                style={styles.suggestion}
              >
                <AppText style={{ flex: 1 }}>{item.name}</AppText>
                <AppText style={{ color: colors.primary, fontWeight: '700' }}>
                  Adicionar novamente
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {!!error && <AppText style={{ color: colors.danger }}>{error}</AppText>}

      {total > 0 && (
        <View style={{ gap: 8 }}>
          <View style={styles.progressLabel}>
            <AppText muted variant="caption">
              {purchased.length} de {total} comprados
            </AppText>
            <AppText variant="caption" style={{ color: colors.primary, fontWeight: '700' }}>
              {Math.round(progress)}%
            </AppText>
          </View>
          <View style={[styles.track, { backgroundColor: colors.border }]}>
            <View
              style={{
                width: progress + '%',
                height: '100%',
                borderRadius: 4,
                backgroundColor: colors.primary,
              }}
            />
          </View>
        </View>
      )}

      {total === 0 ? (
        <View
          style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <AppText variant="subtitle">Sua lista está vazia</AppText>
          <AppText muted>
            Digite um produto acima ou adicione pelo catálogo. Tudo fica salvo no aparelho.
          </AppText>
        </View>
      ) : (
        <>
          {pending.length > 0 && (
            <View style={{ gap: 9 }}>
              <AppText variant="subtitle">Falta comprar ({pending.length})</AppText>
              <View
                style={[
                  styles.group,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {pending.map((item, index) => renderItem(item, index, pending.length))}
              </View>
            </View>
          )}
          {purchased.length > 0 && (
            <View style={{ gap: 9 }}>
              <AppText variant="subtitle">No carrinho ({purchased.length})</AppText>
              <View
                style={[
                  styles.group,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {purchased.map((item, index) => renderItem(item, index, purchased.length))}
              </View>
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  reorder: { gap: 3, alignItems: 'center', justifyContent: 'center' },
  quantityEditor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingBottom: 12,
  },
  quantityInput: { borderWidth: 1, borderRadius: 8, minWidth: 55, padding: 8 },
  editQuantity: { paddingLeft: 51, paddingBottom: 10 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 8,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 5,
    minHeight: 54,
  },
  input: { flex: 1, height: 50, fontSize: 15, paddingVertical: 8 },
  add: { width: 43, height: 43, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  progressLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  track: { height: 6, borderRadius: 4, overflow: 'hidden' },
  group: { borderWidth: 1, borderRadius: 17, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingLeft: 15,
    paddingRight: 12,
    gap: 13,
  },
  check: {
    width: 23,
    height: 23,
    borderWidth: 1.8,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: { flex: 1, paddingVertical: 14, justifyContent: 'center' },
  choose: { minWidth: 26, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  remove: { width: 34, height: 42, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, marginLeft: 51, marginRight: 14 },
  empty: { borderWidth: 1, borderRadius: 17, padding: 22, gap: 8, marginTop: 8 },
});
