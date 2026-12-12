import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Tone = 'warning' | 'success' | 'info';

const tones: Record<Tone, { fg: string; bg: string; icon: ComponentProps<typeof Ionicons>['name'] }> = {
  warning: { fg: colors.warning, bg: colors.warningSoft, icon: 'warning' },
  success: { fg: colors.success, bg: colors.successSoft, icon: 'shield-checkmark' },
  info: { fg: colors.route, bg: colors.routeSoft, icon: 'information-circle' },
};

type Props = { tone?: Tone; title: string; children?: ReactNode };

export function Banner({ tone = 'info', title, children }: Props) {
  const t = tones[tone];
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: t.bg, borderColor: t.fg }]}
    >
      <View style={styles.head}>
        <Ionicons name={t.icon} size={26} color={t.fg} />
        <AppText variant="h3" style={{ color: t.fg, flex: 1 }}>
          {title}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 2, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
