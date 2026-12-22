import { useTheme } from '../theme/ThemeProvider';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radii, spacing } from '../theme/tokens';

type Props = { title: string; description: string };

export function EmptyState({ title, description }: Props) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      testID="empty-state"
    >
      <View style={[styles.tag, { backgroundColor: colors.primarySoft }]}>
        <AppText variant="caption" style={{ ...styles.tagText, color: colors.primary }}>
          EM PREPARAÇÃO
        </AppText>
      </View>
      <AppText variant="subtitle">{title}</AppText>
      <AppText muted>{description}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  tagText: {
    color: colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
