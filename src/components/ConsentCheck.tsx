import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, radius, spacing, touch } from '@/theme';

/** Caixa "Li e aceito" (56px) com link para a política de privacidade. */
export function ConsentCheck({ value, onChange, onReadPolicy }: { value: boolean; onChange: (v: boolean) => void; onReadPolicy?: () => void }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: value }}
        accessibilityLabel="Aceito a política de privacidade e que os meus dados sejam guardados"
        onPress={() => onChange(!value)}
        style={({ pressed }) => [styles.row, { opacity: pressed ? 0.8 : 1 }]}
      >
        <View style={[styles.box, value && styles.boxOn]}>{value ? <Ionicons name="checkmark" size={22} color="#fff" /> : null}</View>
        <AppText variant="label" style={{ flex: 1 }}>
          Li e aceito a política de privacidade e que os meus dados (perfil, mota, voltas e contacto de confiança) sejam
          guardados para a app funcionar.
        </AppText>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={onReadPolicy ?? (() => router.push('/privacidade'))} style={styles.link} hitSlop={8}>
        <Ionicons name="document-text-outline" size={18} color="#5B9BFF" />
        <AppText variant="label" style={{ color: colors.routeText }}>
          Ler a política de privacidade
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.glove },
  box: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.success, borderColor: colors.success },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
});
