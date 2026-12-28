import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';
import { getShoppingItems, type ShoppingItem } from '../../src/features/lists/storage';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getShoppingItems()
        .then((result) => {
          if (active) setItems(result);
        })
        .catch(() => {
          if (active) setItems([]);
        });
      return () => {
        active = false;
      };
    }, []),
  );
  const pending = items.filter((item) => !item.checked);
  return (
    <Screen>
      <View style={{ gap: 4, marginBottom: 12 }}>
        <AppText variant="caption" style={{ color: colors.primary, fontWeight: '700' }}>
          SUAS COMPRAS EM DIA
        </AppText>
        <AppText variant="title" style={{ fontSize: 30 }}>
          Olá, vamos às compras?
        </AppText>
        <AppText muted>Organize o que falta e encontre produtos em poucos toques.</AppText>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/listas')}
        style={{ backgroundColor: colors.primary, borderRadius: 22, padding: 22, gap: 12 }}
      >
        <AppText style={{ color: isDark ? '#102518' : '#FFFFFF', fontWeight: '700' }}>
          MINHA LISTA
        </AppText>
        <AppText
          style={{
            color: isDark ? '#102518' : '#FFFFFF',
            fontSize: 30,
            fontWeight: '800',
            lineHeight: 36,
          }}
        >
          {pending.length} {pending.length === 1 ? 'item pendente' : 'itens pendentes'}
        </AppText>
        <AppText style={{ color: isDark ? '#102518' : '#FFFFFF' }}>
          {items.length
            ? items.length - pending.length + ' de ' + items.length + ' comprados'
            : 'Sua lista está vazia. Comece adicionando um produto.'}
        </AppText>
        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: isDark ? '#102518' : '#FFFFFF',
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 10,
          }}
        >
          <AppText style={{ color: colors.primary, fontWeight: '700' }}>
            {items.length ? 'Abrir lista  →' : 'Criar minha lista  →'}
          </AppText>
        </View>
      </Pressable>
      <AppText variant="subtitle">Acesso rápido</AppText>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/catalogo')}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 18,
            padding: 18,
            minHeight: 130,
            justifyContent: 'space-between',
          }}
        >
          <AppText style={{ fontSize: 27, color: colors.primary }}>⌕</AppText>
          <AppText style={{ fontWeight: '700' }}>Buscar produtos</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/historico')}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 18,
            padding: 18,
            minHeight: 130,
            justifyContent: 'space-between',
          }}
        >
          <AppText style={{ fontSize: 25, color: colors.primary }}>◷</AppText>
          <AppText style={{ fontWeight: '700' }}>Histórico de preços</AppText>
        </Pressable>
      </View>
      {pending.length > 0 && (
        <>
          <AppText variant="subtitle">Próximos itens</AppText>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 16,
            }}
          >
            {pending.slice(0, 4).map((item, index) => (
              <View
                key={item.id}
                style={{
                  paddingVertical: 14,
                  borderBottomWidth: index < Math.min(pending.length, 4) - 1 ? 1 : 0,
                  borderColor: colors.border,
                }}
              >
                <AppText>{item.name}</AppText>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
