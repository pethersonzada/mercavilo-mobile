import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';
import { UpdatePanel } from '../src/features/updates/UpdatePanel';
import { checkRelease } from '../src/features/updates/releases';
import type { ReactNode } from 'react';

jest.mock('expo-constants', () => ({ expoConfig: { version: '0.1.7' } }));
jest.mock('../src/features/updates/releases', () => ({ checkRelease: jest.fn() }));
jest.mock('../src/components/Screen', () => ({
  Screen: ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => (
    <>
      {children}
      {footer}
    </>
  ),
}));
jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: jest.requireActual('../src/theme/ThemeProvider').light,
    isDark: false,
  }),
}));

const release = {
  version: '0.1.8',
  apkUrl:
    'https://github.com/pethersonzada/mercavilo-mobile/releases/download/v0.1.8/mercavilo.apk',
};
const install = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  NativeModules.MercaviloUpdater = { install };
  (checkRelease as jest.Mock).mockResolvedValue(null);
});
afterEach(() => {
  delete NativeModules.MercaviloUpdater;
  jest.restoreAllMocks();
});

test('shows the installed version, stable channel and a real retry', async () => {
  await render(<UpdatePanel />);
  expect(screen.getByText('Seu Mercavilo está atualizado')).toBeTruthy();
  expect(screen.getByText('Versão instalada: 0.1.7')).toBeTruthy();
  expect(screen.queryByText('Estável')).toBeNull();
  await fireEvent.press(screen.getByText('Preferências de atualização'));
  expect(screen.getByText('Estável')).toBeTruthy();
  (checkRelease as jest.Mock).mockRejectedValueOnce(new Error('network'));
  await fireEvent.press(screen.getByLabelText('Buscar atualizações'));
  expect(checkRelease).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Consulta indisponível. Tente novamente.')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Buscar atualizações'));
  expect(screen.getByText('Seu Mercavilo está atualizado')).toBeTruthy();
});

test('uses the native installer and shows actual download progress and failure', async () => {
  (checkRelease as jest.Mock).mockResolvedValue(release);
  let reject!: (reason: Error) => void;
  install.mockReturnValueOnce(new Promise((_resolve, fail) => (reject = fail)));
  await render(<UpdatePanel />);
  expect(screen.getByText('Versão 0.1.8 disponível.')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Baixar e instalar'));
  expect(install).toHaveBeenCalledWith('0.1.8');
  expect(screen.queryByLabelText('Baixar e instalar')).toBeNull();
  await act(async () => DeviceEventEmitter.emit('MercaviloUpdateProgress', 42));
  expect(screen.getByText('Baixando e verificando: 42%')).toBeTruthy();
  await act(async () => reject(new Error('Integridade do APK inválida.')));
  expect(screen.getByText('Integridade do APK inválida.')).toBeTruthy();
  install.mockResolvedValueOnce(undefined);
  await fireEvent.press(screen.getByLabelText('Baixar e instalar'));
  expect(screen.getByText('Confirme a instalação no Android.')).toBeTruthy();
});
