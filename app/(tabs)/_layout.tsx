import { useTheme } from '../../src/theme/ThemeProvider';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabIconName = 'home' | 'lists' | 'catalog' | 'history' | 'settings';

function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  const stroke = { borderColor: color, borderWidth: 2.2 };
  if (name === 'home')
    return (
      <View style={{ width: 25, height: 26, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View
          style={{
            width: 17,
            height: 17,
            borderTopWidth: 2.2,
            borderLeftWidth: 2.2,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
            position: 'absolute',
            top: 4,
          }}
        />
        <View
          style={{
            width: 19,
            height: 14,
            borderBottomWidth: 2.2,
            borderLeftWidth: 2.2,
            borderRightWidth: 2.2,
            borderColor: color,
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              width: 6,
              height: 9,
              borderLeftWidth: 2,
              borderRightWidth: 2,
              borderTopWidth: 2,
              borderColor: color,
            }}
          />
        </View>
      </View>
    );
  if (name === 'lists')
    return (
      <View style={{ width: 25, height: 25, justifyContent: 'space-around', paddingVertical: 2 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 5, height: 5, borderRadius: 2, backgroundColor: color }} />
            <View style={{ height: 2.2, width: 16, backgroundColor: color, borderRadius: 2 }} />
          </View>
        ))}
      </View>
    );
  if (name === 'catalog')
    return (
      <View style={{ width: 24, height: 24, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: 10, height: 10, borderRadius: 3, ...stroke }} />
        ))}
      </View>
    );
  if (name === 'history')
    return (
      <View
        style={{
          width: 25,
          height: 25,
          borderRadius: 13,
          ...stroke,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 2,
            height: 8,
            backgroundColor: color,
            position: 'absolute',
            top: 4,
            left: 10,
          }}
        />
        <View
          style={{
            width: 8,
            height: 2,
            backgroundColor: color,
            position: 'absolute',
            top: 11,
            left: 11,
            transform: [{ rotate: '35deg' }],
          }}
        />
      </View>
    );
  return (
    <View style={{ width: 25, height: 25, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 21,
          height: 21,
          borderRadius: 11,
          ...stroke,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 9, height: 9, borderRadius: 5, ...stroke }} />
      </View>
      {[0, 45, 90, 135].map((angle) => (
        <View
          key={angle}
          style={{
            position: 'absolute',
            width: 2.5,
            height: 25,
            justifyContent: 'space-between',
            alignItems: 'center',
            transform: [{ rotate: angle + 'deg' }],
          }}
        >
          <View style={{ width: 2.5, height: 4, backgroundColor: color, borderRadius: 1 }} />
          <View style={{ width: 2.5, height: 4, backgroundColor: color, borderRadius: 1 }} />
        </View>
      ))}
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '600', fontSize: 11, marginTop: 3, marginBottom: 2 },
        tabBarItemStyle: { paddingVertical: 3 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62 + Math.max(insets.bottom, 12),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarButtonTestID: 'tab-inicio',
          tabBarIcon: ({ color }) => <TabIcon name="home" color={String(color ?? '#647067')} />,
        }}
      />
      <Tabs.Screen
        name="listas"
        options={{
          title: 'Listas',
          tabBarButtonTestID: 'tab-listas',
          tabBarIcon: ({ color }) => <TabIcon name="lists" color={String(color ?? '#647067')} />,
        }}
      />
      <Tabs.Screen
        name="catalogo"
        options={{
          title: 'Catálogo',
          tabBarButtonTestID: 'tab-catalogo',
          tabBarIcon: ({ color }) => <TabIcon name="catalog" color={String(color ?? '#647067')} />,
        }}
      />
      <Tabs.Screen
        name="historico"
        options={{
          title: 'Histórico',
          tabBarButtonTestID: 'tab-historico',
          tabBarIcon: ({ color }) => <TabIcon name="history" color={String(color ?? '#647067')} />,
        }}
      />
      <Tabs.Screen
        name="configuracoes"
        options={{
          title: 'Ajustes',
          tabBarButtonTestID: 'tab-configuracoes',
          tabBarIcon: ({ color }) => <TabIcon name="settings" color={String(color ?? '#647067')} />,
        }}
      />
    </Tabs>
  );
}
