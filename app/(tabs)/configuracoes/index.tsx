import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { AppText } from '../../../src/components/AppText';
import { InfrastructureStatus } from '../../../src/components/InfrastructureStatus';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { Screen } from '../../../src/components/Screen';
import { useInfrastructureStatus } from '../../../src/features/connectivity/useInfrastructureStatus';
import { SettingsGroup, SettingsRow } from '../../../src/features/settings/SettingsGroup';
import { modeLabels } from '../../../src/features/settings/appearance';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { palettes } from '../../../src/theme/palettes';

export default function SettingsScreen() {
  const router = useRouter();
  const { backend, sqlite, retry } = useInfrastructureStatus();
  const { colors, preference, palette } = useTheme();
  const [diagnostics, setDiagnostics] = useState(false);
  return (
    <Screen>
      <AppText variant="title" style={{ fontSize: 28 }}>
        Ajustes
      </AppText>
      <AppText muted>Personalize sua experiência no Mercavilo.</AppText>
      <SettingsGroup title="Preferências">
        <SettingsRow
          title="Aparência"
          icon="◐"
          detail={modeLabels[preference] + ' · ' + palettes[palette].label}
          onPress={() => router.push('/configuracoes/aparencia')}
          last={Platform.OS !== 'android'}
        />
        {Platform.OS === 'android' && (
          <SettingsRow
            title="Atualizações"
            icon="↻"
            detail={'Versão ' + (Constants.expoConfig?.version ?? 'desconhecida')}
            onPress={() => router.push('/configuracoes/atualizacoes')}
            last
          />
        )}
      </SettingsGroup>
      <SettingsGroup title="Dados e armazenamento">
        <SettingsRow
          title="Backup de listas"
          icon="⬒"
          detail="Exportar e restaurar seus dados"
          onPress={() => router.push('/configuracoes/backup')}
          last
        />
      </SettingsGroup>
      <SettingsGroup title="Sobre e suporte">
        <SettingsRow
          title="Diagnóstico e conectividade"
          icon="ⓘ"
          detail={diagnostics ? 'Ocultar status' : 'Banco local e conexão com a API'}
          onPress={() => setDiagnostics((value) => !value)}
          last
        />
        {diagnostics && (
          <View style={{ padding: 14, gap: 12, borderTopWidth: 1, borderColor: colors.border }}>
            <InfrastructureStatus backend={backend} sqlite={sqlite} />
            <PrimaryButton title="Verificar novamente" onPress={retry} />
          </View>
        )}
      </SettingsGroup>
    </Screen>
  );
}
