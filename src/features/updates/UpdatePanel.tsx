import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';
import { AppText } from '../../components/AppText';
import { PrimaryButton } from '../../components/PrimaryButton';
import { checkRelease, type Release } from './releases';

type Status = 'checking' | 'current' | 'available' | 'error';

export function UpdatePanel() {
  const version = Constants.expoConfig?.version;
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>('checking');
  const [release, setRelease] = useState<Release | null>(null);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(-1);
  const [message, setMessage] = useState('');

  async function install() {
    if (!release || busy) return;
    setBusy(true);
    setProgress(-1);
    setMessage('');
    const subscription = DeviceEventEmitter.addListener('MercaviloUpdateProgress', setProgress);
    try {
      await NativeModules.MercaviloUpdater.install(release.version);
      setMessage('Confirme a instalação no Android.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Atualização indisponível.');
    } finally {
      subscription.remove();
      setBusy(false);
    }
  }

  useEffect(() => {
    if (Platform.OS !== 'android' || !version) return;
    let active = true;
    setStatus('checking');
    setRelease(null);
    void checkRelease(version)
      .then((result) => {
        if (!active) return;
        setRelease(result);
        setStatus(result ? 'available' : 'current');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [attempt, version]);

  if (Platform.OS !== 'android') return null;

  return (
    <>
      <AppText variant="subtitle">Atualizações</AppText>
      <AppText variant="caption">Versão instalada: {version ?? 'Desconhecida'}</AppText>
      {!version ? (
        <AppText muted>Não foi possível identificar a versão instalada.</AppText>
      ) : (
        <>
          {status === 'checking' && <AppText muted>Consultando atualizações...</AppText>}
          {status === 'current' && <AppText>Não há atualização disponível.</AppText>}
          {status === 'error' && <AppText muted>Consulta indisponível. Tente novamente.</AppText>}
          {status === 'available' && release && (
            <>
              <AppText>Versão {release.version} disponível.</AppText>
              {busy ? (
                <AppText>
                  Baixando e verificando: {progress < 0 ? 'aguarde' : progress + '%'}
                </AppText>
              ) : (
                <PrimaryButton title="Baixar e instalar" onPress={() => void install()} />
              )}
              {!!message && <AppText muted>{message}</AppText>}
            </>
          )}
          {status !== 'checking' && !busy && (
            <PrimaryButton title="Buscar atualizações" onPress={() => setAttempt((n) => n + 1)} />
          )}
        </>
      )}
    </>
  );
}
