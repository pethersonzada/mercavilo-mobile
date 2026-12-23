import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import * as SQLite from 'expo-sqlite';

export const light = {
  background: '#F5F7F3',
  surface: '#FFFFFF',
  primary: '#155E42',
  primarySoft: '#E0F0E6',
  text: '#17251F',
  muted: '#56655D',
  border: '#DFE8E1',
  danger: '#A03435',
  onPrimary: '#FFFFFF',
};
export const dark = {
  background: '#111416',
  surface: '#1D2325',
  primary: '#91CDB2',
  primarySoft: '#263B33',
  text: '#F2F5F3',
  muted: '#AAB7B1',
  border: '#35403B',
  danger: '#F3A4A4',
  onPrimary: '#10251B',
};
type Preference = 'system' | 'light' | 'dark';
const Context = createContext<{
  colors: typeof light;
  isDark: boolean;
  preference: Preference;
  change: (p: Preference) => void;
} | null>(null);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<Preference>('system');
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('mercavilo-theme.db');
        await db.execAsync(
          'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
        );
        const row = await db.getFirstAsync<{ value: string }>(
          "SELECT value FROM settings WHERE key = 'theme'",
        );
        if (active && (row?.value === 'dark' || row?.value === 'light' || row?.value === 'system'))
          setPreference(row.value);
      } catch {
        /* Storage unavailable: retain current preference. */
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  const change = (p: Preference) => {
    setPreference(p);
    void (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('mercavilo-theme.db');
        await db.execAsync(
          'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
        );
        await db.runAsync('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', 'theme', p);
      } catch {
        /* Storage unavailable: retain current preference. */
      }
    })();
  };
  const isDark = preference === 'dark' || (preference === 'system' && system === 'dark');
  return (
    <Context.Provider value={{ colors: isDark ? dark : light, isDark, preference, change }}>
      {children}
    </Context.Provider>
  );
}
export function useTheme() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('ThemeProvider ausente');
  return ctx;
}
