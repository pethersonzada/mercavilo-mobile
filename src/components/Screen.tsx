import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

type Props = { children: ReactNode; testID?: string; headerShown?: boolean; footer?: ReactNode };
export function Screen({ children, testID, headerShown = false, footer }: Props) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      testID={testID}
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={headerShown ? ['left', 'right'] : ['top', 'left', 'right']}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {footer}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
});
