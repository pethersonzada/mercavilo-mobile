import { useState } from 'react';
import { Share, TextInput, View } from 'react-native';
import { AppText } from '../../../components/AppText';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { useTheme } from '../../../theme/ThemeProvider';
import { createShoppingBackup } from './export';
import { restoreShoppingBackup } from './restore';
import { parseShoppingBackup } from './validate';
import type { ShoppingBackup } from './types';

export function BackupPanel() {
  const { colors } = useTheme();
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState<ShoppingBackup | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setStatus('');
    try {
      await action();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Não foi possível concluir a operação');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <AppText muted>
        Compartilhe o JSON e guarde uma cópia completa fora do aplicativo antes de desinstalar. O
        conteúdo inclui suas listas de compras.
      </AppText>
      <PrimaryButton
        title="Compartilhar backup em texto"
        onPress={() =>
          void run(async () => {
            const backup = await createShoppingBackup();
            await Share.share({ message: JSON.stringify(backup) });
            setStatus('Confira se o destino recebeu e salvou o JSON completo.');
          })
        }
      />
      <TextInput
        accessibilityLabel="JSON do backup"
        placeholder="Cole aqui o JSON completo"
        placeholderTextColor={colors.border}
        value={input}
        editable={!busy}
        multiline
        autoCorrect={false}
        autoCapitalize="none"
        onChangeText={(value) => {
          setInput(value);
          setPreview(null);
          setStatus('');
        }}
        style={{
          color: colors.text,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 12,
          padding: 12,
          minHeight: 100,
          maxHeight: 200,
          textAlignVertical: 'top',
        }}
      />
      <PrimaryButton
        title="Validar backup"
        onPress={() =>
          void run(async () => {
            setPreview(null);
            setPreview(parseShoppingBackup(JSON.parse(input)));
          })
        }
      />
      {preview && (
        <View style={{ gap: 8 }}>
          <AppText>
            {preview.lists.length} listas e {preview.items.length} itens encontrados.
          </AppText>
          <AppText muted>
            A restauração exige uma instalação sem dados locais existentes.
          </AppText>
          <PrimaryButton
            title="Confirmar restauração"
            onPress={() =>
              void run(async () => {
                await restoreShoppingBackup(preview);
                setPreview(null);
                setInput('');
                setStatus('Backup restaurado. Confira suas listas.');
              })
            }
          />
        </View>
      )}
      {busy && <AppText muted>Processando...</AppText>}
      {!!status && <AppText accessibilityLiveRegion="polite">{status}</AppText>}
    </View>
  );
}
