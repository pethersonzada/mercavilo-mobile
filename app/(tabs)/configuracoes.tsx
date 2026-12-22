import { Pressable, View } from 'react-native';
import { useTheme } from '../../src/theme/ThemeProvider';
import { AppText } from '../../src/components/AppText';
import { InfrastructureStatus } from '../../src/components/InfrastructureStatus';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Screen } from '../../src/components/Screen';
import { environment, getApiAddressLabel } from '../../src/config/environment';
import { useInfrastructureStatus } from '../../src/features/connectivity/useInfrastructureStatus';

import { UpdatePanel } from '../../src/features/updates/UpdatePanel';

export default function SettingsScreen() {
  const { backend, sqlite, retry } = useInfrastructureStatus();
  const { colors, preference, change } = useTheme();
  return (
    <Screen>
      <AppText variant="title">Configurações</AppText>
      <AppText muted>Conectividade e armazenamento local</AppText>
      <AppText variant="subtitle">Aparência</AppText>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['system', 'light', 'dark'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ checked: preference === value }}
            onPress={() => change(value)}
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: preference === value ? colors.primary : colors.border,
              backgroundColor: preference === value ? colors.primarySoft : colors.surface,
            }}
          >
            <AppText style={{ fontWeight: preference === value ? '800' : '400' }}>
              {value === 'system' ? 'Sistema' : value === 'light' ? 'Claro' : 'Escuro'}
            </AppText>
          </Pressable>
        ))}
      </View>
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
