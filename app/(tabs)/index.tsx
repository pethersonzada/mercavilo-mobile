import { useTheme } from '../../src/theme/ThemeProvider';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../src/components/AppText';
import { InfrastructureStatus } from '../../src/components/InfrastructureStatus';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Screen } from '../../src/components/Screen';
import { useInfrastructureStatus } from '../../src/features/connectivity/useInfrastructureStatus';
import { colors, radii, spacing } from '../../src/theme/tokens';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { backend, sqlite } = useInfrastructureStatus();
  return (
    <Screen>
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <AppText variant="caption" style={[styles.eyebrow, { color: colors.primary }]}>
          COMPRAS MAIS ORGANIZADAS
        </AppText>
        <AppText variant="title">Mercavilo</AppText>
        <AppText muted>
          Um espaço para organizar suas compras e acompanhar preços. As funcionalidades principais
          serão liberadas nas próximas etapas.
        </AppText>
      </View>
      <View style={styles.actions}>
        <AppText variant="subtitle">Conheça as seções</AppText>
        <PrimaryButton title="Abrir listas" onPress={() => router.push('/listas')} />
        <PrimaryButton title="Explorar catálogo" onPress={() => router.push('/catalogo')} />
        <PrimaryButton title="Ver histórico de preços" onPress={() => router.push('/historico')} />
      </View>
      <InfrastructureStatus backend={backend} sqlite={sqlite} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  eyebrow: { color: colors.primary, fontWeight: '800', letterSpacing: 1 },
  actions: { gap: spacing.sm },
});
