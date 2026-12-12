import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
};

/** Interruptor em forma de pílula (56px de altura), para filas horizontais de opções. */
export function PillToggle({ label, value, onChange, icon }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [styles.pill, value ? styles.on : styles.off, { opacity: pressed ? 0.8 : 1 }]}
    >
      <Ionicons name={value ? 'checkmark-circle' : icon ?? 'ellipse-outline'} size={22} color={value ? colors.route : colors.textSecondary} />
      <AppText variant="label" style={{ color: value ? colors.text : colors.textSecondary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: touch.glove,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  on: { backgroundColor: colors.routeSoft, borderColor: colors.route, boxShadow: '0px 0px 14px rgba(45,127,249,0.35)' },
  off: { backgroundColor: colors.surface, borderColor: colors.border },
});
