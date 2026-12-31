import Constants from 'expo-constants';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  DeviceEventEmitter,
  NativeModules,
  Platform,
  Pressable,
  View,
} from 'react-native';
import { AppText } from '../../components/AppText';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../theme/ThemeProvider';
import { checkRelease, type Release } from './releases';

type Status = 'checking' | 'current' | 'available' | 'error';

export function UpdatePanel() {
  const version = Constants.expoConfig?.version;
  const { colors } = useTheme();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>('checking');
  const [release, setRelease] = useState<Release | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [preferences, setPreferences] = useState(false);
  const [busy, setBusy] = useState(false);
  const installing = useRef(false);
  const [progress, setProgress] = useState(-1);
  const [message, setMessage] = useState('');
  const [installError, setInstallError] = useState(false);

  async function install() {
    if (!release || installing.current) return;
    installing.current = true;
    setBusy(true);
    setProgress(-1);
    setMessage('');
    setInstallError(false);
    const subscription = DeviceEventEmitter.addListener(
      'MercaviloUpdateProgress',
      (value: number) =>
        setProgress(Number.isFinite(value) && value >= 0 ? Math.min(100, Math.round(value)) : -1),
    );
    try {
      await NativeModules.MercaviloUpdater.install(release.version);
      setMessage('Confirme a instalação no Android.');
    } catch (error) {
      setInstallError(true);
      setMessage(error instanceof Error ? error.message : 'Atualização indisponível.');
    } finally {
      subscription.remove();
      installing.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (Platform.OS !== 'android' || !version) return;
    let active = true;
    setStatus('checking');
    setRelease(null);
    setMessage('');
    void checkRelease(version)
      .then((result) => {
        if (!active) return;
        setRelease(result);
        setStatus(result ? 'available' : 'current');
        setCheckedAt(new Date());
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [attempt, version]);

  const supported = Platform.OS === 'android' && !!version;
  const title = !supported
    ? 'Atualização indisponível'
    : status === 'checking'
      ? 'Buscando atualizações'
      : status === 'current'
        ? 'Seu Mercavilo está atualizado'
        : status === 'available'
          ? 'Nova versão disponível'
          : 'Não foi possível verificar';
  return (
    <Screen
      headerShown
      footer={
        supported && !busy && status !== 'checking' ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 24,
              paddingVertical: 12,
              gap: 8,
            }}
          >
            {status === 'available' && release && (
              <PrimaryButton title="Baixar e instalar" onPress={() => void install()} />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buscar atualizações"
              onPress={() => setAttempt((n) => n + 1)}
              style={{
                minHeight: 48,
                borderRadius: 24,
                backgroundColor: status === 'available' ? colors.primarySoft : colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                padding: 10,
              }}
            >
              <AppText
                style={{
                  color: status === 'available' ? colors.primary : colors.onPrimary,
                  fontWeight: '700',
                }}
              >
                Verificar atualizações
              </AppText>
            </Pressable>
          </View>
        ) : undefined
      }
    >
      <AppText variant="title" style={{ fontSize: 28 }}>
        Atualizações
      </AppText>
      <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View
            style={{
              backgroundColor: colors.primarySoft,
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {supported && status === 'checking' ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <AppText
                style={{ fontSize: 26, color: status === 'error' ? colors.danger : colors.primary }}
              >
                {status === 'current' ? '✓' : status === 'error' ? '!' : '↻'}
              </AppText>
            )}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText style={{ fontSize: 19, fontWeight: '700' }}>{title}</AppText>
            <AppText muted variant="caption">
              Versão instalada: {version ?? 'Desconhecida'}
            </AppText>
          </View>
        </View>
        {!supported ? (
          <AppText muted>Não foi possível verificar a versão neste dispositivo.</AppText>
        ) : (
          <>
            {status === 'current' && (
              <AppText muted variant="caption">
                Não há atualização disponível.
              </AppText>
            )}
            {status === 'error' && <AppText muted>Consulta indisponível. Tente novamente.</AppText>}
            {status === 'available' && release && (
              <AppText>Versão {release.version} disponível.</AppText>
            )}
          </>
        )}
        {busy && (
          <View style={{ gap: 8 }}>
            <AppText accessibilityLiveRegion="polite">
              Baixando e verificando: {progress < 0 ? 'aguarde' : progress + '%'}
            </AppText>
            {progress < 0 ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: progress }}
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.primarySoft,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{ height: '100%', width: `${progress}%`, backgroundColor: colors.primary }}
                />
              </View>
            )}
          </View>
        )}
        {!!message && (
          <AppText
            accessibilityLiveRegion="polite"
            style={{ color: installError ? colors.danger : colors.text }}
          >
            {message}
          </AppText>
        )}
      </View>
      {supported && (
        <View style={{ gap: 14 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: preferences }}
            onPress={() => setPreferences((value) => !value)}
            style={{
              minHeight: 48,
              backgroundColor: colors.surface,
              borderRadius: 24,
              paddingHorizontal: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <AppText style={{ flex: 1, fontWeight: '600' }}>Preferências de atualização</AppText>
            <AppText muted>{preferences ? '⌃' : '›'}</AppText>
          </Pressable>
          {preferences && (
            <View
              style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 16, gap: 12 }}
            >
              <AppText style={{ fontWeight: '700' }}>Canal de atualizações</AppText>
              <View
                style={{
                  alignSelf: 'flex-start',
                  borderRadius: 12,
                  backgroundColor: colors.primarySoft,
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                }}
              >
                <AppText style={{ color: colors.primary, fontWeight: '600' }}>Estável</AppText>
              </View>
              <AppText muted variant="caption">
                Recebe versões estáveis publicadas no GitHub. O APK é verificado antes de abrir o
                instalador do Android.
              </AppText>
              <AppText muted variant="caption">
                Última verificação:{' '}
                {checkedAt ? checkedAt.toLocaleString('pt-BR') : 'Ainda não concluída'}
              </AppText>
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}
