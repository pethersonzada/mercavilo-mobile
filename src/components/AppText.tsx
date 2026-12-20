import type { ReactNode } from 'react';
import { StyleSheet, Text, type TextStyle } from 'react-native';
import { colors, fontSizes } from '../theme/tokens';

type TextVariant = 'body' | 'title' | 'subtitle' | 'caption';

type Props = {
  children: ReactNode;
  variant?: TextVariant;
  muted?: boolean;
  style?: TextStyle;
  testID?: string;
};

export function AppText({ children, variant = 'body', muted = false, style, testID }: Props) {
  return (
    <Text
      testID={testID}
      accessibilityRole={variant === 'title' || variant === 'subtitle' ? 'header' : undefined}
      style={[styles.base, styles[variant], muted && styles.muted, style]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: { color: colors.text, fontSize: fontSizes.body, lineHeight: 24 },
  title: { fontSize: fontSizes.title, fontWeight: '800', lineHeight: 38 },
  subtitle: { fontSize: fontSizes.subtitle, fontWeight: '700', lineHeight: 28 },
  body: { fontSize: fontSizes.body, lineHeight: 24 },
  caption: { fontSize: fontSizes.caption, lineHeight: 20 },
  muted: { color: colors.muted },
});
