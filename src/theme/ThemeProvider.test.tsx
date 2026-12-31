import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { ThemeProvider, useTheme } from './ThemeProvider';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

const execAsync = jest.fn();
const getFirstAsync = jest.fn();
const runAsync = jest.fn();
let change: ReturnType<typeof useTheme>['change'];
let changePalette: ReturnType<typeof useTheme>['changePalette'];

function Probe() {
  const theme = useTheme();
  change = theme.change;
  changePalette = theme.changePalette;
  return (
    <>
      <Text>{theme.preference}</Text>
      <Text>{theme.palette}</Text>
      <Text>{theme.colors.primary}</Text>
    </>
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue({
    execAsync,
    getFirstAsync,
    runAsync,
  });
  getFirstAsync.mockResolvedValue({ value: 'light' });
  runAsync.mockResolvedValue({ changes: 1 });
});

test('restores the saved preference on startup', async () => {
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByText('light')).toBeTruthy();
});

test('does not let a delayed startup read override the newest user choice', async () => {
  let finishRead!: (value: { value: string }) => void;
  getFirstAsync.mockReturnValueOnce(new Promise((resolve) => (finishRead = resolve)));
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  await act(async () => change('dark'));
  expect(screen.getByText('dark')).toBeTruthy();
  await act(async () => finishRead({ value: 'light' }));
  expect(screen.getByText('dark')).toBeTruthy();
  expect(runAsync).toHaveBeenLastCalledWith(expect.any(String), 'theme', 'dark');
  expect(SQLite.openDatabaseAsync).toHaveBeenCalledTimes(1);
});

test('serializes writes and persists the last choice during rapid changes', async () => {
  let finishWrite!: () => void;
  runAsync.mockReturnValueOnce(new Promise<void>((resolve) => (finishWrite = resolve)));
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  await act(async () => change('dark'));
  expect(runAsync).toHaveBeenCalledTimes(1);
  await act(async () => {
    change('system');
    change('light');
  });
  expect(screen.getByText('light')).toBeTruthy();
  expect(runAsync).toHaveBeenCalledTimes(1);
  await act(async () => finishWrite());
  expect(runAsync).toHaveBeenCalledTimes(2);
  expect(runAsync).toHaveBeenLastCalledWith(expect.any(String), 'theme', 'light');
});

test('restores a saved green palette and keeps existing theme preference', async () => {
  getFirstAsync.mockImplementation((sql: string) =>
    Promise.resolve({
      value: sql.includes("'palette'") ? 'oliva' : 'dark',
    }),
  );
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByText('dark')).toBeTruthy();
  expect(screen.getByText('oliva')).toBeTruthy();
  expect(screen.getByText('#BCD78A')).toBeTruthy();
});

test('does not overwrite a new palette with a delayed SQLite read', async () => {
  let finishRead!: (value: { value: string }) => void;
  getFirstAsync
    .mockResolvedValueOnce({ value: 'light' })
    .mockReturnValueOnce(new Promise((resolve) => (finishRead = resolve)));
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  await act(async () => changePalette('esmeralda'));
  await act(async () => finishRead({ value: 'oliva' }));
  expect(screen.getByText('esmeralda')).toBeTruthy();
  expect(screen.getByText('#08754E')).toBeTruthy();
  expect(runAsync).toHaveBeenLastCalledWith(expect.any(String), 'palette', 'esmeralda');
});

test('serializes rapid changes independently for mode and palette', async () => {
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  await act(async () => {
    changePalette('salvia');
    change('dark');
    changePalette('musgo');
  });
  expect(screen.getByText('musgo')).toBeTruthy();
  expect(screen.getByText('dark')).toBeTruthy();
  expect(runAsync).toHaveBeenCalledWith(expect.any(String), 'theme', 'dark');
  expect(runAsync).toHaveBeenLastCalledWith(expect.any(String), 'palette', 'musgo');
});
