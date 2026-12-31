import { View } from 'react-native';
import { AppText } from '../../../src/components/AppText';
import { Screen } from '../../../src/components/Screen';
import { BackupPanel } from '../../../src/features/lists/backup/BackupPanel';
import { useTheme } from '../../../src/theme/ThemeProvider';

export default function BackupScreen() {
  const { colors } = useTheme();
  return (
    <Screen headerShown>
      <AppText variant="title" style={{ fontSize: 28 }}>
        Backup de listas
      </AppText>
      <View style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 16 }}>
        <BackupPanel />
      </View>
    </Screen>
  );
}
