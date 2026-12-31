import { fireEvent, render, screen } from '@testing-library/react-native';
import * as SQLite from 'expo-sqlite';
import AppearanceScreen from '../app/(tabs)/configuracoes/aparencia';
import { ThemeProvider } from '../src/theme/ThemeProvider';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('../src/components/Screen', () => ({ Screen: 'View' }));

const runAsync = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue({
    execAsync: jest.fn(),
    getFirstAsync: jest.fn().mockResolvedValue(null),
    runAsync,
  });
});

test('shows just five green palettes and applies chosen mode and color immediately', async () => {
  await render(
    <ThemeProvider>
      <AppearanceScreen />
    </ThemeProvider>,
  );
  expect(screen.getAllByRole('radio')).toHaveLength(8);
  for (const name of ['Floresta', 'Esmeralda', 'Sálvia', 'Oliva', 'Musgo']) {
    expect(screen.getByRole('radio', { name })).toBeTruthy();
  }
  await fireEvent.press(screen.getByRole('radio', { name: 'Escuro' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Sálvia' }));
  expect(screen.getByText('Escuro · Sálvia')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Sálvia', checked: true })).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Floresta', checked: false })).toBeTruthy();
  expect(runAsync).toHaveBeenCalledWith(expect.any(String), 'theme', 'dark');
  expect(runAsync).toHaveBeenCalledWith(expect.any(String), 'palette', 'salvia');
});
