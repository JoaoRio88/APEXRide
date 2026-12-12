import { StyleSheet, Pressable, View } from 'react-native';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  /** Cor do chip ativo (laranja por defeito; azul para filtros de estrada). */
  activeColor?: string;
};

/**
 * Seletor segmentado em "Modo Luvas" (substitui sliders finos, difíceis de usar com luvas).
 */
export function ChipGroup<T extends string>({ options, value, onChange, accessibilityLabel, activeColor = colors.primary }: Props<T>) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [
              styles.chip,
              active ? { backgroundColor: activeColor, borderColor: activeColor, boxShadow: `0px 4px 16px ${activeColor}66` } : styles.inactive,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <AppText variant="bodyStrong" style={{ color: active ? colors.onPrimary : colors.text }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: touch.gap },
  chip: {
    minHeight: touch.glove,
    minWidth: 72,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  inactive: { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
});
