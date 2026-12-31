import { isPalette, palettes, paletteKeys } from './palettes';

function luminance(hex: string): number {
  const channels = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}
function contrast(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test.each(paletteKeys)('keeps readable accent text and controls in both modes: %s', (key) => {
  const accent = palettes[key];
  expect(contrast(accent.light, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  expect(contrast(accent.light, accent.lightSoft)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(accent.dark, '#10251B')).toBeGreaterThanOrEqual(4.5);
  expect(contrast(accent.dark, accent.darkSoft)).toBeGreaterThanOrEqual(4.5);
});

test('rejects invalid or inherited palette names', () => {
  expect(isPalette('floresta')).toBe(true);
  for (const value of ['blue', 'constructor', '__proto__', 1, null])
    expect(isPalette(value)).toBe(false);
});
