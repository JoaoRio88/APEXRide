import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';

type Props = {
  title: string;
  /** Resumo mostrado quando está fechado (ex.: "Rita · avisos ligados"). */
  summary?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  accent?: string;
  initiallyOpen?: boolean;
  children: ReactNode;
};

/** Secção que abre e fecha com um toque (cabeçalho de 56px, para usar com luvas). */
export function Collapsible({ title, summary, icon, accent = colors.border, initiallyOpen = false, children }: Props) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={[styles.box, { borderLeftColor: accent }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}${summary ? `, ${summary}` : ''}. ${open ? 'Fechar' : 'Abrir'}`}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.head, { opacity: pressed ? 0.85 : 1 }]}
      >
        {icon ? <Ionicons name={icon} size={24} color={accent === colors.border ? colors.textSecondary : accent} /> : null}
        <View style={{ flex: 1 }}>
          <AppText variant="h3">{title}</AppText>
          {summary ? (
            <AppText variant="caption" color="textSecondary" numberOfLines={1}>
              {summary}
            </AppText>
          ) : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={26} color={colors.textSecondary} />
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.glove + 8, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md },
});
