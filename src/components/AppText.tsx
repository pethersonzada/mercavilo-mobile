import type { ReactNode } from 'react';
import { StyleSheet, Text, type TextStyle, type TextProps } from 'react-native';
import { fontSizes } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

type TextVariant = 'body' | 'title' | 'subtitle' | 'caption';
type Props = {
  children: ReactNode;
  variant?: TextVariant;
  muted?: boolean;
  style?: TextStyle;
  testID?: string;
  accessibilityLiveRegion?: TextProps['accessibilityLiveRegion'];
};
export function AppText({
  children,
  variant = 'body',
  muted = false,
  style,
  testID,
  accessibilityLiveRegion,
}: Props) {
  const { colors } = useTheme();
  return (
    <Text
      testID={testID}
      accessibilityLiveRegion={accessibilityLiveRegion}
      accessibilityRole={variant === 'title' || variant === 'subtitle' ? 'header' : undefined}
      style={[styles.base, styles[variant], { color: muted ? colors.muted : colors.text }, style]}
    >
      {children}
    </Text>
  );
}
const styles = StyleSheet.create({
  base: { fontSize: fontSizes.body, lineHeight: 24 },
  title: { fontSize: fontSizes.title, fontWeight: '800', lineHeight: 38 },
  subtitle: { fontSize: fontSizes.subtitle, fontWeight: '700', lineHeight: 28 },
  body: { fontSize: fontSizes.body, lineHeight: 24 },
  caption: { fontSize: fontSizes.caption, lineHeight: 20 },
});
