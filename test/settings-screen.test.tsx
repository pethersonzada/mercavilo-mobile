import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import SettingsScreen from '../app/(tabs)/configuracoes';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-constants', () => ({ expoConfig: { version: '0.1.7' } }));
jest.mock('../src/components/Screen', () => ({ Screen: 'View' }));
jest.mock('../src/features/connectivity/useInfrastructureStatus', () => ({
  useInfrastructureStatus: () => ({
    backend: 'disponivel',
    sqlite: 'disponivel',
    retry: jest.fn(),
  }),
}));
jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: jest.requireActual('../src/theme/ThemeProvider').light,
    preference: 'dark',
    palette: 'musgo',
  }),
}));

test('opens each settings destination and retains diagnostics access', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  try {
    await render(<SettingsScreen />);
    expect(screen.getByText('Escuro · Musgo')).toBeTruthy();
    expect(screen.getByText('Versão 0.1.7')).toBeTruthy();
    for (const [label, route] of [
      ['Aparência', '/configuracoes/aparencia'],
      ['Atualizações', '/configuracoes/atualizacoes'],
      ['Backup de listas', '/configuracoes/backup'],
    ]) {
      await fireEvent.press(screen.getByLabelText(label!));
      expect(mockPush).toHaveBeenLastCalledWith(route);
    }
    await fireEvent.press(screen.getByLabelText('Diagnóstico e conectividade'));
    expect(screen.getByText('Banco no aparelho: Disponível')).toBeTruthy();
    expect(screen.getByLabelText('Verificar novamente')).toBeTruthy();
  } finally {
    jest.restoreAllMocks();
  }
});
