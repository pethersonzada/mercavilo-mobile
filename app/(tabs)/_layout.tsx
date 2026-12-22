import { useTheme } from '../../src/theme/ThemeProvider';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '../../src/theme/tokens';

type TabIconName = 'home' | 'lists' | 'catalog' | 'history' | 'settings';

const tabSymbols: Record<TabIconName, string> = {
  home: '⌂',
  lists: '☷',
  catalog: '▦',
  history: '◷',
  settings: '⚙',
};

function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  return (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ color, fontSize: 25, fontWeight: '700', lineHeight: 29, textAlign: 'center' }}
    >
      {tabSymbols[name]}
    </Text>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarButtonTestID: 'tab-inicio',
          tabBarIcon: ({ color }) => <TabIcon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="listas"
        options={{
          title: 'Listas',
          tabBarButtonTestID: 'tab-listas',
          tabBarIcon: ({ color }) => <TabIcon name="lists" color={color} />,
        }}
      />
      <Tabs.Screen
        name="catalogo"
        options={{
          title: 'Catálogo',
          tabBarButtonTestID: 'tab-catalogo',
          tabBarIcon: ({ color }) => <TabIcon name="catalog" color={color} />,
        }}
      />
      <Tabs.Screen
        name="historico"
        options={{
          title: 'Histórico',
          tabBarButtonTestID: 'tab-historico',
          tabBarIcon: ({ color }) => <TabIcon name="history" color={color} />,
        }}
      />
      <Tabs.Screen
        name="configuracoes"
        options={{
          title: 'Ajustes',
          tabBarButtonTestID: 'tab-configuracoes',
          tabBarIcon: ({ color }) => <TabIcon name="settings" color={color} />,
        }}
      />
    </Tabs>
  );
}
