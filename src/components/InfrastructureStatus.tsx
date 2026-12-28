import { useTheme } from '../theme/ThemeProvider';
import { environment, getApiAddressLabel } from '../config/environment';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radii, spacing } from '../theme/tokens';
import type { ConnectionStatus } from '../features/connectivity/useInfrastructureStatus';

type Props = { backend: ConnectionStatus; sqlite: ConnectionStatus };
const statusLabels: Record<ConnectionStatus, string> = {
  verificando: 'Verificando',
  disponivel: 'Disponível',
  indisponivel: 'Indisponível',
};

const statusColors: Record<ConnectionStatus, string> = {
  verificando: colors.muted,
  disponivel: colors.primary,
  indisponivel: colors.danger,
};

function StatusRow({ label, status }: { label: string; status: ConnectionStatus }) {
  return (
    <View style={styles.row}>
      <View
        accessible={false}
        style={[styles.indicator, { backgroundColor: statusColors[status] }]}
      />
      <AppText>
        {label}: {statusLabels[status]}
      </AppText>
    </View>
  );
}

export function InfrastructureStatus({ backend, sqlite }: Props) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.panel, { backgroundColor: colors.primarySoft }]}
      accessibilityLiveRegion="polite"
      testID="infrastructure-status"
    >
      <AppText variant="subtitle">Estado do ambiente</AppText>
      <StatusRow label="Banco no aparelho" status={sqlite} />
      <StatusRow label="Backend" status={backend} />
      <AppText muted variant="caption">
        API: {getApiAddressLabel(environment.apiUrl)}
      </AppText>
      {backend === 'indisponivel' && (
        <AppText muted variant="caption">
          O aplicativo continua disponível sem conexão com a API.
        </AppText>
      )}
      {sqlite === 'indisponivel' && (
        <AppText muted variant="caption">
          Não foi possível acessar o banco local. Tente verificar novamente em Configurações.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radii.md,
    padding: spacing.md,
    backgroundColor: colors.primarySoft,
    gap: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  indicator: { width: 10, height: 10, borderRadius: 5 },
});
