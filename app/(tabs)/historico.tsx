import { EmptyState } from '../../src/components/EmptyState';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';

export default function HistoryScreen() {
  return (
    <Screen>
      <AppText variant="title">Histórico de preços</AppText>
      <EmptyState
        title="Histórico em preparação"
        description="Acompanhamento e comparação de preços ainda não estão disponíveis."
      />
    </Screen>
  );
}
