import { Tabs } from 'expo-router';
import { colors } from '../../src/theme/tokens';

export default function TabsLayout() {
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
        options={{ title: 'Início', tabBarButtonTestID: 'tab-inicio' }}
      />
      <Tabs.Screen
        name="listas"
        options={{ title: 'Listas', tabBarButtonTestID: 'tab-listas' }}
      />
      <Tabs.Screen
        name="catalogo"
        options={{ title: 'Catálogo', tabBarButtonTestID: 'tab-catalogo' }}
      />
      <Tabs.Screen
        name="historico"
        options={{ title: 'Histórico', tabBarButtonTestID: 'tab-historico' }}
      />
      <Tabs.Screen
        name="configuracoes"
        options={{ title: 'Ajustes', tabBarButtonTestID: 'tab-configuracoes' }}
      />
    </Tabs>
  );
}
