import { Stack } from 'expo-router';
import { useTheme } from '../../../src/theme/ThemeProvider';

export default function SettingsLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerBackTitle: 'Ajustes',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="aparencia" options={{ title: 'Mercavilo' }} />
      <Stack.Screen name="atualizacoes" options={{ title: 'Mercavilo' }} />
      <Stack.Screen name="backup" options={{ title: 'Mercavilo' }} />
    </Stack>
  );
}
