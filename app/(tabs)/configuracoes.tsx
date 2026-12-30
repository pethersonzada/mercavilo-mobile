import { Pressable, View } from 'react-native';
import { useState } from 'react';
import { useTheme } from '../../src/theme/ThemeProvider';
import { AppText } from '../../src/components/AppText';
import { InfrastructureStatus } from '../../src/components/InfrastructureStatus';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Screen } from '../../src/components/Screen';
import { useInfrastructureStatus } from '../../src/features/connectivity/useInfrastructureStatus';
import { BackupPanel } from '../../src/features/lists/backup/BackupPanel';
import { UpdatePanel } from '../../src/features/updates/UpdatePanel';

export default function SettingsScreen() {
  const { backend, sqlite, retry } = useInfrastructureStatus();
  const { colors, preference, change } = useTheme();
  const [diagnostics, setDiagnostics] = useState(false);
  return (
    <Screen>
      <AppText variant="title" style={{ fontSize: 28 }}>
        Ajustes
      </AppText>
      <AppText muted>Personalize sua experiência no Mercavilo.</AppText>
      <AppText variant="subtitle">Aparência</AppText>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 14,
          gap: 12,
        }}
      >
        <AppText muted variant="caption">
          Tema do aplicativo
        </AppText>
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
                backgroundColor: preference === value ? colors.primarySoft : colors.background,
              }}
            >
              <AppText style={{ fontWeight: preference === value ? '700' : '400' }}>
                {value === 'system' ? 'Sistema' : value === 'light' ? 'Claro' : 'Escuro'}
              </AppText>
            </Pressable>
          ))}
        </View>
        <AppText muted variant="caption">
          A opção Sistema acompanha as configurações do Android.
        </AppText>
      </View>
      <AppText variant="subtitle">Backup de listas</AppText>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
        }}
      >
        <BackupPanel />
      </View>
      <AppText variant="subtitle">Atualizações</AppText>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
        }}
      >
        <UpdatePanel />
      </View>
      <AppText variant="subtitle">Sobre o aplicativo</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Diagnóstico e conectividade"
        accessibilityState={{ expanded: diagnostics }}
        onPress={() => setDiagnostics((value) => !value)}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
        }}
      >
        <AppText>Diagnóstico e conectividade</AppText>
        <AppText style={{ color: colors.primary }}>{diagnostics ? 'Ocultar' : 'Ver'}</AppText>
      </Pressable>
      {diagnostics && (
        <View style={{ gap: 12 }}>
          <InfrastructureStatus backend={backend} sqlite={sqlite} />
          <PrimaryButton title="Verificar novamente" onPress={retry} />
        </View>
      )}
    </Screen>
  );
}
