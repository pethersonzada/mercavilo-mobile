import { ActivityIndicator } from 'react-native';
import { colors } from '../theme/tokens';

export function LoadingIndicator() {
  return <ActivityIndicator color={colors.primary} accessibilityLabel="Carregando" />;
}
