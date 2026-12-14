import { Alert } from 'react-native';
import { AppText, Card, ChipGroup } from '@/components/ui';
import { reloadApp, saveThemeMode, type ThemeMode } from '@/platform/themePreference';
import { themeMode } from '@/theme';

/** Escolha do tema (no Perfil). As cores são lidas no arranque, por isso a app reinicia. */
export function ThemeSettings() {
  const change = (mode: ThemeMode) => {
    if (mode === themeMode) return;
    Alert.alert(
      mode === 'claro' ? 'Mudar para o tema claro?' : 'Mudar para o tema escuro?',
      'A app reinicia para aplicar as cores. Se tiveres uma viagem em curso, ela continua.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Mudar',
          onPress: async () => {
            try {
              saveThemeMode(mode);
              await reloadApp();
            } catch (e) {
              Alert.alert('Não foi possível mudar o tema', e instanceof Error ? e.message : String(e));
            }
          },
        },
      ],
    );
  };
  return (
    <Card>
      <ChipGroup<ThemeMode>
        accessibilityLabel="Tema da app"
        value={themeMode}
        onChange={change}
        options={[
          { value: 'escuro', label: 'Escuro' },
          { value: 'claro', label: 'Claro' },
        ]}
      />
      <AppText variant="caption" color="textSecondary">
        O escuro poupa bateria e não encandeia à noite. O claro usa tons suaves de areia, mais fáceis de ler ao sol.
      </AppText>
    </Card>
  );
}
