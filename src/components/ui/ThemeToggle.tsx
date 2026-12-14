import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { reloadApp, saveThemeMode } from '@/platform/themePreference';
import { colors, isLight, touch } from '@/theme';

/**
 * Sol/lua no cabeçalho: alterna entre tema escuro e claro com um toque.
 * As cores são lidas no arranque, por isso a app recarrega (cerca de 1 segundo);
 * a viagem em curso e o plano ficam guardados.
 */
export function ThemeToggle() {
  const toggle = async () => {
    try {
      saveThemeMode(isLight ? 'escuro' : 'claro');
      await reloadApp();
    } catch (e) {
      console.warn('[tema] não foi possível mudar', e);
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isLight ? 'Mudar para tema escuro' : 'Mudar para tema claro'}
      onPress={toggle}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={isLight ? 'moon' : 'sunny'} size={26} color={isLight ? colors.text : colors.warning} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: touch.glove, height: touch.glove, alignItems: 'center', justifyContent: 'center' },
});
