import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { colors, spacing, touch } from '@/theme';
import { AppText } from './AppText';

type Props = {
  title: string;
  hint?: string;
  action?: { label: string; onPress: () => void };
  /** Elemento extra à direita (ex.: botão de filtro). */
  right?: ReactNode;
};

export function SectionHeader({ title, hint, action, right }: Props) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, marginTop: spacing.sm }}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="h2">{title}</AppText>
        {hint ? (
          <AppText variant="caption" color="textSecondary">
            {hint}
          </AppText>
        ) : null}
      </View>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          hitSlop={touch.hitSlop}
          style={{ minHeight: touch.min, justifyContent: 'center' }}
        >
          <AppText variant="label" style={{ color: colors.routeText }}>
            {action.label}
          </AppText>
        </Pressable>
      ) : null}
      {right}
    </View>
  );
}
