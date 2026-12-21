import { AppText } from '../../src/components/AppText';
import { InfrastructureStatus } from '../../src/components/InfrastructureStatus';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Screen } from '../../src/components/Screen';
import { environment, getApiAddressLabel } from '../../src/config/environment';
import { useInfrastructureStatus } from '../../src/features/connectivity/useInfrastructureStatus';

import { UpdatePanel } from '../../src/features/updates/UpdatePanel';

export default function SettingsScreen() {
  const { backend, sqlite, retry } = useInfrastructureStatus();
  return (
    <Screen>
      <AppText variant="title">Configurações</AppText>
      <AppText muted>Conectividade e armazenamento local</AppText>
      <InfrastructureStatus backend={backend} sqlite={sqlite} />
      <AppText variant="caption" muted>
        API configurada: {getApiAddressLabel(environment.apiUrl)}
      </AppText>
      <PrimaryButton title="Verificar novamente" onPress={retry} />
      <UpdatePanel />
      <AppText muted variant="caption">
        Nenhuma configuração de conta está disponível nesta etapa.
      </AppText>
    </Screen>
  );
}
