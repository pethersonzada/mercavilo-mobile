import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { isPalette, palettes, type Palette } from './palettes';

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
  palette: Palette;
  changePalette: (p: Palette) => void;
} | null>(null);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<Preference>('system');
  const [palette, setPalette] = useState<Palette>('floresta');
  const revision = useRef(0);
  const paletteRevision = useRef(0);
  const connection = useRef<Promise<SQLite.SQLiteDatabase> | null>(null);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const database = useCallback(() => {
    if (!connection.current) {
      connection.current = SQLite.openDatabaseAsync('mercavilo-theme.db')
        .then(async (db) => {
          await db.execAsync(
            'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
          );
          return db;
        })
        .catch((error: unknown) => {
          connection.current = null;
          throw error;
        });
    }
    return connection.current;
  }, []);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const db = await database();
        const row = await db.getFirstAsync<{ value: string }>(
          "SELECT value FROM settings WHERE key = 'theme'",
        );
        if (
          active &&
          revision.current === 0 &&
          (row?.value === 'dark' || row?.value === 'light' || row?.value === 'system')
        ) {
          setPreference(row.value);
        }
        const saved = await db.getFirstAsync<{ value: string }>(
          "SELECT value FROM settings WHERE key = 'palette'",
        );
        if (active && paletteRevision.current === 0 && isPalette(saved?.value)) {
          setPalette(saved.value);
        }
      } catch {
        /* Storage unavailable: retain current preference. */
      }
    })();
    return () => {
      active = false;
    };
  }, [database]);
  const change = useCallback(
    (p: Preference) => {
      const currentRevision = ++revision.current;
      setPreference(p);
      writes.current = writes.current
        .then(async () => {
          // The latest choice supersedes pending writes that have not started.
          if (currentRevision !== revision.current) return;
          const db = await database();
          if (currentRevision !== revision.current) return;
          await db.runAsync('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', 'theme', p);
        })
        .catch(() => {
          /* Storage unavailable: retain current preference. */
        });
    },
    [database],
  );
  const changePalette = useCallback(
    (p: Palette) => {
      const currentRevision = ++paletteRevision.current;
      setPalette(p);
      writes.current = writes.current
        .then(async () => {
          if (currentRevision !== paletteRevision.current) return;
          const db = await database();
          if (currentRevision !== paletteRevision.current) return;
          await db.runAsync(
            'INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)',
            'palette',
            p,
          );
        })
        .catch(() => {
          /* Storage unavailable: retain current preference. */
        });
    },
    [database],
  );
  const isDark = preference === 'dark' || (preference === 'system' && system === 'dark');
  const value = useMemo(() => {
    const accent = palettes[palette];
    return {
      colors: {
        ...(isDark ? dark : light),
        primary: isDark ? accent.dark : accent.light,
        primarySoft: isDark ? accent.darkSoft : accent.lightSoft,
      },
      isDark,
      preference,
      change,
      palette,
      changePalette,
    };
  }, [isDark, preference, change, palette, changePalette]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useTheme() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('ThemeProvider ausente');
  return ctx;
}
