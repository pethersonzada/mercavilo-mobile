import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radii, spacing } from '../theme/tokens';

type Props = { title: string; description: string };

export function EmptyState({ title, description }: Props) {
  return (
    <View style={styles.card}>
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
});
