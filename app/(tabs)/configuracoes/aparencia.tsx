import { View } from 'react-native';
import { AppText } from '../../../src/components/AppText';
import { Screen } from '../../../src/components/Screen';
import { SettingsGroup, SettingsRow } from '../../../src/features/settings/SettingsGroup';
import { modeLabels } from '../../../src/features/settings/appearance';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { paletteKeys, palettes } from '../../../src/theme/palettes';

const modes = ['system', 'light', 'dark'] as const;
const icons = { system: '◉', light: '☼', dark: '☾' };

export default function AppearanceScreen() {
  const { colors, isDark, preference, change, palette, changePalette } = useTheme();
  return (
    <Screen headerShown>
      <AppText variant="title" style={{ fontSize: 28 }}>
        Aparência
      </AppText>
      <AppText muted variant="caption">
        As alterações são aplicadas imediatamente.
      </AppText>
      <View
        style={{
          backgroundColor: colors.primarySoft,
          padding: 16,
          borderRadius: 18,
          flexDirection: 'row',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: colors.primary,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <AppText style={{ color: colors.onPrimary, fontSize: 24 }}>◐</AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={{ fontWeight: '700' }}>Prévia da aparência</AppText>
          <AppText muted variant="caption">
            {modeLabels[preference]} · {palettes[palette].label}
          </AppText>
        </View>
      </View>
      <SettingsGroup title="Modo">
        {modes.map((mode, index) => (
          <SettingsRow
            key={mode}
            title={modeLabels[mode]}
            icon={icons[mode]}
            selected={preference === mode}
            onPress={() => change(mode)}
            last={index === modes.length - 1}
          />
        ))}
      </SettingsGroup>
      <AppText muted variant="caption">
        Escolha a cor usada nos destaques e controles.
      </AppText>
      <SettingsGroup title="Paleta de cores">
        {paletteKeys.map((key, index) => {
          const accent = palettes[key];
          return (
            <SettingsRow
              key={key}
              title={accent.label}
              swatches={isDark ? [accent.dark, accent.darkSoft] : [accent.light, accent.lightSoft]}
              selected={palette === key}
              onPress={() => changePalette(key)}
              last={index === paletteKeys.length - 1}
            />
          );
        })}
      </SettingsGroup>
    </Screen>
  );
}
