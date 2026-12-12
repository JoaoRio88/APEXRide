import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  description?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  value: boolean;
  onChange: (value: boolean) => void;
};

/**
 * Alternador em linha inteira: toda a linha é tocável (56px+),
 * com estado ON/OFF escrito e não só por cor.
 */
export function ToggleRow({ label, description, icon, value, onChange }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [styles.row, value && styles.rowOn, { opacity: pressed ? 0.85 : 1 }]}
    >
      {icon ? <Ionicons name={icon} size={26} color={value ? colors.primary : colors.textSecondary} /> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong">{label}</AppText>
        {description ? (
          <AppText variant="caption" color="textSecondary">
            {description}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.pill, value ? styles.pillOn : styles.pillOff]}>
        <AppText variant="label" style={{ color: value ? colors.onPrimary : colors.textSecondary }}>
          {value ? 'SIM' : 'NÃO'}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touch.glove + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  rowOn: { borderColor: colors.primary },
  pill: { minWidth: 64, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.primary },
  pillOff: { backgroundColor: colors.surfaceRaised },
});
