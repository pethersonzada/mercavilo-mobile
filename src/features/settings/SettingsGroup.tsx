import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { useTheme } from '../../theme/ThemeProvider';

export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <AppText style={{ fontWeight: '700', fontSize: 15 }}>{title}</AppText>
      <View style={{ backgroundColor: colors.surface, borderRadius: 18, overflow: 'hidden' }}>
        {children}
      </View>
    </View>
  );
}

export function SettingsRow({
  title,
  detail,
  icon,
  onPress,
  selected,
  last = false,
  swatches,
}: {
  title: string;
  detail?: string;
  icon?: string;
  onPress: () => void;
  selected?: boolean;
  last?: boolean;
  swatches?: readonly [string, string];
}) {
  const { colors } = useTheme();
  const radio = selected !== undefined;
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityLabel={title}
      accessibilityHint={detail}
      accessibilityState={radio ? { checked: selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 58,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: selected || pressed ? colors.primarySoft : colors.surface,
        borderBottomWidth: last ? 0 : 1,
        borderColor: colors.border,
      })}
    >
      {swatches ? (
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {swatches.map((color) => (
            <View
              key={color}
              style={{
                width: 20,
                height: 20,
                borderRadius: 7,
                backgroundColor: color,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          ))}
        </View>
      ) : icon ? (
        <View style={{ width: 28, alignItems: 'center' }}>
          <AppText style={{ color: colors.primary, fontSize: 23 }}>{icon}</AppText>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText style={{ fontWeight: radio ? '500' : '600' }}>{title}</AppText>
        {!!detail && (
          <AppText muted variant="caption">
            {detail}
          </AppText>
        )}
      </View>
      {radio ? (
        <View
          style={{
            width: 21,
            height: 21,
            borderRadius: 11,
            borderWidth: 2,
            borderColor: selected ? colors.primary : colors.muted,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {selected && (
            <View
              style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary }}
            />
          )}
        </View>
      ) : (
        <AppText muted style={{ fontSize: 24 }}>
          ›
        </AppText>
      )}
    </Pressable>
  );
}
