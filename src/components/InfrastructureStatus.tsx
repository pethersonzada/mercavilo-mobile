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

export function InfrastructureStatus({ backend, sqlite }: Props) {
  return (
    <View style={styles.panel}>
      <AppText variant="subtitle">Estado do ambiente</AppText>
      <AppText>Banco no aparelho: {statusLabels[sqlite]}</AppText>
      <AppText>Backend local: {statusLabels[backend]}</AppText>
      {backend === 'indisponivel' && (
        <AppText muted variant="caption">
          O aplicativo continua disponível sem conexão com a API.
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
});
