import { EmptyState } from '../../src/components/EmptyState';
import { AppText } from '../../src/components/AppText';
import { Screen } from '../../src/components/Screen';

export default function CatalogScreen() {
  return (
    <Screen>
      <AppText variant="title">Catálogo</AppText>
      <EmptyState
        title="Catálogo em preparação"
        description="O catálogo de produtos será incluído em uma próxima etapa. Nenhum produto foi cadastrado."
      />
    </Screen>
  );
}
