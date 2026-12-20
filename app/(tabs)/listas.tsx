import { EmptyState } from '../../src/components/EmptyState';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';

export default function ListsScreen() {
  return (
    <Screen>
      <AppText variant="title">Listas</AppText>
      <EmptyState
        title="Listas em preparação"
        description="Aqui você poderá organizar suas compras. Ainda não é possível criar ou editar listas."
      />
    </Screen>
  );
}
