import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, gradients, radius, shadows, spacing, touch, typography } from '@/theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success' | 'warning' | 'outlineRoute' | 'danger';
type Size = 'glove' | 'hero';

type Props = {
  label: string;
  onPress?: () => void;
  icon?: ComponentProps<typeof Ionicons>['name'];
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
};

const variantStyles: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary },
  secondary: { bg: colors.surfaceRaised, fg: colors.text, border: colors.border },
  ghost: { bg: 'transparent', fg: colors.primary, border: colors.primary },
  success: { bg: colors.success, fg: colors.onSuccess },
  warning: { bg: colors.warning, fg: colors.onWarning },
  outlineRoute: { bg: colors.routeSoft, fg: colors.routeText, border: colors.route },
  danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
};

const variantEffects: Partial<Record<Variant, object>> = {
  primary: { backgroundImage: gradients.primary, boxShadow: shadows.glowPrimary },
  success: { backgroundImage: gradients.success, boxShadow: shadows.glowSuccess },
};

/**
 * Botão "Modo Luvas": mínimo 56px de altura, largura total por defeito,
 * rótulo grande e feedback visual forte ao toque.
 */
export function GloveButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  size = 'glove',
  disabled,
  loading,
  style,
  accessibilityHint,
}: Props) {
  const v = variantStyles[variant];
  const height = size === 'hero' ? touch.hero : touch.glove;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      hitSlop={touch.hitSlop}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: height,
          backgroundColor: v.bg,
          borderColor: v.border ?? v.bg,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        !disabled && variantEffects[variant],
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={size === 'hero' ? 28 : 24} color={v.fg} /> : null}
          <AppText style={[typography.button, { color: v.fg }]}>{label}</AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
