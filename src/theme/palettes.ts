export const palettes = {
  floresta: {
    label: 'Floresta',
    light: '#155E42',
    lightSoft: '#E0F0E6',
    dark: '#91CDB2',
    darkSoft: '#263B33',
  },
  esmeralda: {
    label: 'Esmeralda',
    light: '#08754E',
    lightSoft: '#D9F4E7',
    dark: '#72DDB1',
    darkSoft: '#183D30',
  },
  salvia: {
    label: 'Sálvia',
    light: '#4C7054',
    lightSoft: '#E4EFE4',
    dark: '#A5C9A8',
    darkSoft: '#303E32',
  },
  oliva: {
    label: 'Oliva',
    light: '#5A712E',
    lightSoft: '#E8EED8',
    dark: '#BCD78A',
    darkSoft: '#363E25',
  },
  musgo: {
    label: 'Musgo',
    light: '#405C43',
    lightSoft: '#E1EADB',
    dark: '#B0CC9D',
    darkSoft: '#303C2C',
  },
} as const;

export type Palette = keyof typeof palettes;
export const paletteKeys = Object.keys(palettes) as Palette[];

export function isPalette(value: unknown): value is Palette {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(palettes, value);
}
